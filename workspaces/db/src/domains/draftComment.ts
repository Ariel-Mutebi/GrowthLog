import type { PrismaClient } from '../types.js';
import { Unauthorised, NotFound } from '../errors.js';
import { getAccess, atLeast, type AccessCheckData } from './draft.js';

/** Require commenter access on a draft, returning the user's level. */
async function requireCommenter(db: PrismaClient, data: AccessCheckData) {
  const access = await getAccess(db, data);
  if (!atLeast(access, 'COMMENTER')) throw new Unauthorised();
  return access;
}

export interface RequireThreadData extends AccessCheckData {
  threadId: string;
}

/** Resolve a thread to its draft and check access on that draft. */
async function requireThread(db: PrismaClient, data: RequireThreadData) {
  const { threadId, draftId, userId } = data;

  const thread = await db.orm.public.DraftThread
    .select('draftId', 'resolvedAt')
    .where({ id: threadId, draftId })
    .first();
  
  if (!thread) throw new NotFound();

  const access = await requireCommenter(db, { draftId, userId });

  return { ...thread, access };
}

type YjsId = {
  client: number;
  clock: number;
};

/** The output of Y.relativePositionToJSON. */
type AnchorJson = {
  type?: YjsId;
  tname?: string;
  item?: YjsId;
  assoc?: number;
};

export interface CreateThreadData {
  draftId: string;
  userId: string;
  anchorStart: AnchorJson;
  anchorEnd: AnchorJson;
  quotedText: string;
  text: string;
}

/** Create a thread along with its opening comment. */
export async function createThread(db: PrismaClient, data: CreateThreadData): Promise<{ id: string }> {
  const { userId, text, ...thread } = data;
  await requireCommenter(db, data);

  return await db.orm.public.DraftThread
    .select('id')
    .create({
      ...thread,
      creatorId: userId,
      comments: (comments) => comments.create([{ commenterId: userId, text }]),
    });
}

interface Commenter {
  id: string;
  forename: string;
  surname: string;
  avatarKey?: string;
}

interface Comment {
  id: string;
  text: string;
  createdAt: Date;
  updatedAt: Date;
  commenter: Commenter;
}

interface Thread {
  id: string;
  anchorStart: AnchorJson;
  anchorEnd: AnchorJson;
  quotedText: string;
  resolvedAt: Date | null;
  createdAt: Date;
  comments: Comment[];
}

const includeComments = (db: PrismaClient) =>
  db.orm.public.DraftThread.fragment((thread) =>
    thread.include('comments', (comments) =>
      comments
        .select('id', 'text', 'createdAt', 'updatedAt')
        .include('commenter', (user) =>
          user
            .select('id', 'forename', 'surname')
            .include('avatar', (avatar) => avatar.include('image', (image) => image.select('key'))),
        )
        .where({ deletedAt: null })
        .orderBy((comment) => comment.createdAt.asc()),
    ),
  );

const THREAD_FIELDS = ['id', 'anchorStart', 'anchorEnd', 'quotedText', 'resolvedAt', 'createdAt'] as const;

/** List a draft's threads with their live comments, oldest first. */
export async function listThreads(db: PrismaClient, data: AccessCheckData): Promise<Thread[]> {
  await requireCommenter(db, data);

  const threads = await db.orm.public.DraftThread
    .with(includeComments(db))
    .select(...THREAD_FIELDS)
    .where({ draftId: data.draftId })
    .orderBy((thread) => thread.createdAt.asc())
    .all();

  return threads
    .map(({ anchorStart, anchorEnd, comments, ...rest }) => ({
      ...rest,
      anchorStart: anchorStart as AnchorJson,
      anchorEnd: anchorEnd as AnchorJson,
      comments: comments.map(({ commenter, ...rest }) => ({
        ...rest,
        commenter: {
          id: commenter!.id,
          forename: commenter!.forename,
          surname: commenter!.surname,
          ...(commenter!.avatar?.image?.key && { avatarKey: commenter!.avatar?.image?.key }),
        },
      })),
    }));
}

/** Get a thread with its live comments */
export async function getThread(db: PrismaClient, data: RequireThreadData): Promise<Thread> {
  const { userId, draftId, threadId } = data;
  await requireThread(db, { userId, draftId, threadId });

  const thread = await db.orm.public.DraftThread
    .with(includeComments(db))
    .select(...THREAD_FIELDS)
    .where({ id: threadId, draftId })
    .first();

  if (!thread) throw new NotFound();
  const { anchorStart, anchorEnd, comments, ...rest } = thread;

  return {
    ...rest,
    anchorStart: anchorStart as AnchorJson,
    anchorEnd: anchorEnd as AnchorJson,
    comments: comments.map(({ commenter, ...rest }) => ({
      ...rest,
      commenter: {
        id: commenter!.id,
        forename: commenter!.forename,
        surname: commenter!.surname,
        ...(commenter!.avatar?.image?.key && { avatarKey: commenter!.avatar?.image?.key }),
      },
    })),
  };
}

export interface CreateReplyData extends RequireThreadData {
  text: string;
}

/** Reply to a thread. */
export async function reply(db: PrismaClient, data: CreateReplyData): Promise<void> {
  const { userId, draftId, threadId, text } = data;
  await requireThread(db, { userId, threadId, draftId });

  await db.orm.public.DraftComment
    .create({ threadId, commenterId: userId, text });
}

export interface EditCommentData extends RequireThreadData {
  commentId: string;
  text: string;
}

/** Edit your own comment. */
export async function editComment(db: PrismaClient, data: EditCommentData): Promise<void> {
  const { threadId, draftId, userId, commentId, text } = data;

  const comment = await db.orm.public.DraftComment
    .select('commenterId')
    .where({
      id: commentId,
      threadId,
      deletedAt: null,
    })
    .first();

  if (!comment) throw new NotFound();
  
  await requireThread(db, { threadId, userId, draftId });
  if (comment.commenterId !== userId) throw new Unauthorised();

  await db.orm.public.DraftComment
    .where({
      id: commentId,
      threadId,
      deletedAt: null,
    })
    .updateFirst({ text });
}

export interface DeleteCommentData extends RequireThreadData {
  commentId: string;
}

/** Soft delete a comment. Allowed for its writer and the draft's author. */
export async function deleteComment(db: PrismaClient, data: DeleteCommentData): Promise<void> {
  const { commentId, userId, draftId, threadId } = data;

  const comment = await db.orm.public.DraftComment
    .select('commenterId')
    .where({ id: commentId, deletedAt: null })
    .first();

  if (!comment) throw new NotFound();
  
  const { access } = await requireThread(db, { threadId, userId, draftId });

  if (comment.commenterId !== userId && access !== 'AUTHOR') {
    throw new Unauthorised();
  }

  await db.orm.public.DraftComment
    .where({ id: commentId })
    .updateFirst({ deletedAt: new Date() });
}

interface ResolvedData extends RequireThreadData {
  resolved: boolean;
}

/** Resolve or reopen a thread. */
export async function setResolved(db: PrismaClient, data: ResolvedData): Promise<void> {
  const { threadId, draftId, userId, resolved } = data;
  const thread = await requireThread(db, { threadId, userId, draftId });

  // Keep the original resolver if it's already in the requested state.
  if (Boolean(thread.resolvedAt) === resolved) return;

  await db.orm.public.DraftThread
    .where({ id: threadId })
    .updateFirst({
      resolvedAt: resolved ? new Date() : null,
      resolvedById: resolved ? userId : null,
    });
}

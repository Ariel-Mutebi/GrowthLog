import type { PrismaClient } from '../types.js';
import { Unauthorised, NotFound } from '../errors.js';
import { getAccess, atLeast, type AccessCheckData } from './draft.js';

/** Require commenter access on a draft, returning the user's level. */
async function requireCommenter(db: PrismaClient, data: AccessCheckData) {
  const access = await getAccess(db, data);
  if (!atLeast(access, 'COMMENTER')) throw new Unauthorised();
  return access;
}

interface RequireThreadData {
  threadId: string;
  userId: string;
}

/** Resolve a thread to its draft and check access on that draft. */
async function requireThread(db: PrismaClient, data: RequireThreadData) {
  const { threadId, userId } = data;

  const thread = await db.orm.public.DraftThread
    .select('draftId', 'resolvedAt')
    .where({ id: threadId })
    .first();
  
  if (!thread) throw new NotFound();

  const access = await requireCommenter(db, {
    draftId: thread.draftId,
    userId,
  });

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

interface CreateThreadData {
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
  username: string;
}

interface Comment {
  id: string;
  text: string;
  createdAt: Date;
  updatedAt: Date;
  commenter: Commenter | null;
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

/** List a draft's threads with their live comments, oldest first. */
export async function listThreads(db: PrismaClient, data: AccessCheckData): Promise<Thread[]> {
  await requireCommenter(db, data);

  const threads = await db.orm.public.DraftThread
    .select('id', 'anchorStart', 'anchorEnd', 'quotedText', 'resolvedAt', 'createdAt')
    .include('comments', (comments) =>
      comments
        .select('id', 'text', 'createdAt', 'updatedAt')
        .include('commenter', (user) => user.select('id', 'username'))
        .where({ deletedAt: null })
        .orderBy((comment) => comment.createdAt.asc()),
    )
    .where({ draftId: data.draftId })
    .orderBy((thread) => thread.createdAt.asc())
    .all();

  return threads
    .filter((thread) => thread.comments.length > 0)
    .map((thread) => ({
      ...thread,
      anchorStart: thread.anchorStart as AnchorJson,
      anchorEnd: thread.anchorEnd as AnchorJson,
    }));
}

interface CreateReplyData extends RequireThreadData {
  text: string;
}

interface ReplyMetadata {
  id: string;
  createdAt: Date;
}

/** Reply to a thread. */
export async function reply(db: PrismaClient, data: CreateReplyData): Promise<ReplyMetadata> {
  const { userId, threadId, text } = data;
  await requireThread(db, { userId, threadId });

  return await db.orm.public.DraftComment
    .select('id', 'createdAt')
    .create({ threadId, commenterId: userId, text });
}

interface EditCommentData {
  commentId: string;
  userId: string;
  text: string;
}

/** Edit your own comment. */
export async function editComment(db: PrismaClient, data: EditCommentData): Promise<void> {
  const { commentId, userId, text } = data;

  const comment = await db.orm.public.DraftComment
    .select('threadId', 'commenterId')
    .where({ id: commentId, deletedAt: null })
    .first();

  if (!comment) throw new NotFound();
  
  await requireThread(db, {
    threadId: comment.threadId,
    userId,
  });

  if (comment.commenterId !== userId) throw new Unauthorised();

  await db.orm.public.DraftComment
    .where({ id: commentId, deletedAt: null })
    .updateFirst({ text });
}

interface RemoveCommentData {
  commentId: string;
  userId: string;
}

/** Soft delete a comment. Allowed for its writer and the draft's author. */
export async function removeComment(db: PrismaClient, data: RemoveCommentData): Promise<void> {
  const { commentId, userId } = data;

  const comment = await db.orm.public.DraftComment
    .select('threadId', 'commenterId')
    .where({ id: commentId, deletedAt: null })
    .first();

  if (!comment) throw new NotFound();
  
  const { access } = await requireThread(db, {
    threadId: comment.threadId,
    userId,
  });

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
  const { threadId, userId, resolved } = data;
  const thread = await requireThread(db, { threadId, userId });

  // Keep the original resolver if it's already in the requested state.
  if (Boolean(thread.resolvedAt) === resolved) return;

  await db.orm.public.DraftThread
    .where({ id: threadId })
    .updateFirst({
      resolvedAt: resolved ? new Date() : null,
      resolvedById: resolved ? userId : null,
    });
}

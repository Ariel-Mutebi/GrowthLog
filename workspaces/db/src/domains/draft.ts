import type { PrismaClient } from '../types.js';
import { NotFound, Unauthorised } from '../errors.js';

interface Metadata {
  id: string;
  title: string | null;
}

const getMetadata = (db: PrismaClient) =>
  db.orm.public.Draft.fragment((drafts) => drafts.select('id', 'title'));

/** Create a draft, returning its id and title. */
export async function create(db: PrismaClient, authorId: string): Promise<Metadata> {
  return await db.orm.public.Draft
    .with(getMetadata(db))
    .create({ authorId });
}

interface ListMetadata extends Metadata {
  updatedAt: Date;
  state: 'private' | 'shared' | 'posted';
}

/** List non-deleted drafts. */
export async function list(db: PrismaClient, authorId: string): Promise<ListMetadata[]> {
  const drafts = await db.orm.public.Draft
    .select('id', 'title', 'updatedAt')
    .include('post', (post) => post.select('id'))
    .include('collaborators', (collaborators) => collaborators.count())
    .where({ authorId, deletedAt: null })
    .all();

  return drafts.map(({ post, collaborators, ...draft }) => ({
    ...draft,
    state: post ? 'posted' : collaborators > 0 ? 'shared' : 'private',
  }));
}

interface DeletedMetadata extends Metadata {
  deletedAt: Date;
}

/** List soft-deleted drafts. */
export async function listDeleted(db: PrismaClient, authorId: string): Promise<DeletedMetadata[]> {
  const drafts = await db.orm.public.Draft
    .select('id', 'title', 'deletedAt')
    .where({ authorId })
    .where((draft) => draft.deletedAt.neq(null))
    .all();

  // Type guard
  return drafts.filter((draft): draft is DeletedMetadata => draft.deletedAt !== null);
}

export interface AccessCheckData {
  userId: string;
  draftId: string;
}

type AccessLevel = 'AUTHOR' | 'EDITOR' | 'COMMENTER' | 'READER';

/** Get a user's access level on a draft */
export async function getAccess(db: PrismaClient, data: AccessCheckData, notDeleted = true): Promise<AccessLevel> {
  const { userId, draftId } = data;

  const draft = await db.orm.public.Draft
    .select('authorId')
    .include('collaborators', (collaborators) => collaborators.select('role').where({ userId }))
    .where({
      id: draftId,
      ...(notDeleted && { deletedAt: null }),
    })
    .first();

  if (!draft) throw new NotFound();
  if (draft.authorId === userId) return 'AUTHOR';

  const [collaborator] = draft.collaborators;
  if (!collaborator) throw new NotFound();

  return collaborator.role;
}

const RANK = {
  READER: 10,
  COMMENTER: 20,
  EDITOR: 30,
  AUTHOR: 40,
} as const satisfies Record<AccessLevel, number>;

/** Enforce minimum access level. */
export const atLeast = (level: AccessLevel, minimum: AccessLevel) => RANK[level] >= RANK[minimum];

interface RenameData extends AccessCheckData {
  title: string;
}

/** Let the author or an editor change a draft's title */
export async function rename(db: PrismaClient, data: RenameData): Promise<Metadata> {
  const { title, userId, draftId } = data;

  const access = await getAccess(db, { userId, draftId });
  if (!atLeast(access, 'EDITOR')) throw new Unauthorised();

  const draft = await db.orm.public.Draft
    .with(getMetadata(db))
    .where({ id: draftId, deletedAt: null })
    .updateFirst({ title });

  if (!draft) throw new NotFound();

  return draft;
}

type Bytes =  Uint8Array<ArrayBufferLike>;

/** Load byte content. Callers must have checked access. */
export async function loadContent(db: PrismaClient, id: string): Promise<Bytes | null> {
  const draft = await db.orm.public.Draft
    .select('content')
    .where({ id, deletedAt: null })
    .first();

  if (!draft) throw new NotFound();

  return draft.content;
}

interface StoreContentData {
  id: string;
  content: Bytes;
}

/** Store byte content. Callers must have checked access. */
export async function storeContent(db: PrismaClient, data: StoreContentData): Promise<void> {
  const { id, content } = data;

  const draft = await db.orm.public.Draft
    .where({ id, deletedAt: null })
    .updateFirst({ content });

  if (!draft) throw new NotFound();
}

/** Soft-delete a draft */
export async function softDelete(db: PrismaClient, data: AccessCheckData): Promise<void> {
  const access = await getAccess(db, data);

  if (!atLeast(access, 'AUTHOR')) {
    throw new Unauthorised();
  }

  await db.orm.public.Draft
    .where({
      id: data.draftId,
      deletedAt: null,
    })
    .updateFirst({ deletedAt: new Date() });
}

/** Restore a soft-deleted draft */
export async function restore(db: PrismaClient, data: AccessCheckData): Promise<void> {
  const access = await getAccess(db, data, false);

  if (!atLeast(access, 'AUTHOR')) {
    throw new Unauthorised();
  }

  const draft = await db.orm.public.Draft
    .where({ id: data.draftId })
    .updateFirst({ deletedAt: null });

  if (!draft) throw new NotFound();
}

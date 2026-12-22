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

interface AccessCheckData {
  userId: string;
  draftId: string;
}

type AccessLevel = 'AUTHOR' | 'EDITOR' | 'COMMENTER' | 'READER';

/** Access control gate */
async function checkAccess(db: PrismaClient, data: AccessCheckData): Promise<AccessLevel> {
  const { userId, draftId } = data;

  const author = await db.orm.public.Draft
    .select('id')
    .where({ id: draftId })
    .where((draft) => draft.authorId.eq(userId))
    .first();

  if (author) return 'AUTHOR';

  const collaborator = await db.orm.public.Collaborator
    .select('role')
    .where({ userId, draftId })
    .first();

  if (!collaborator) throw new NotFound();

  return collaborator.role;
}

interface RenameData extends AccessCheckData {
  title: string;
}

/** Let the author or an editor change a draft's title */
export async function rename(db: PrismaClient, data: RenameData): Promise<Metadata> {
  const { title, userId, draftId } = data;

  const access = await checkAccess(db, { userId, draftId });
  const allowed = ['AUTHOR', 'EDITOR'];

  if (!allowed.includes(access)) throw new Unauthorised();

  const draft = await db.orm.public.Draft
    .with(getMetadata(db))
    .where({ id: draftId })
    .updateFirst({ title });

  if (!draft) throw new NotFound();

  return draft;
}

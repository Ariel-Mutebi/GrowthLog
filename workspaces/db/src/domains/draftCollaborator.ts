import {
  getAccess,
  atLeast,
  type AccessCheckData,
} from './draft.js';
import type { PrismaClient } from '../types.js';
import { NotFound, Unauthorised } from '../errors.js';

type Role = 'EDITOR' | 'COMMENTER' | 'READER';

export interface CollaboratorData extends AccessCheckData {
  collaboratorId: string;
  role: Role;
}

/** Add a collaborator to a draft. */
export async function addCollaborator(db: PrismaClient, data: CollaboratorData): Promise<void> {
  const { userId, draftId, collaboratorId, role } = data;

  const access = await getAccess(db, { userId, draftId });
  if (!atLeast(access, 'READER')) throw new NotFound();
  if (!atLeast(access, 'AUTHOR')) throw new Unauthorised();

  await db.orm.public.Collaborator.create({
    draftId,
    role,
    userId: collaboratorId,
  });
}

/** Change a collaborator's role. */
export async function changeRole(db: PrismaClient, data: CollaboratorData): Promise<void> {
  const { userId, draftId, collaboratorId, role } = data;

  const access = await getAccess(db, { userId, draftId });
  if (!atLeast(access, 'READER')) throw new NotFound();
  if (!atLeast(access, 'AUTHOR')) throw new Unauthorised();

  await db.orm.public.Collaborator
    .where({ userId: collaboratorId })
    .updateFirst({ role });
}

/** Remove a collaborator. */
export async function removeCollaborator(db: PrismaClient, data: Omit<CollaboratorData, 'role'>): Promise<void> {
  const { userId, draftId, collaboratorId } = data;

  const access = await getAccess(db, { userId, draftId });
  if (!atLeast(access, 'READER')) throw new NotFound();
  if (!atLeast(access, 'AUTHOR')) throw new Unauthorised();

  await db.orm.public.Collaborator
    .where({ userId: collaboratorId })
    .deleteFirst();
}

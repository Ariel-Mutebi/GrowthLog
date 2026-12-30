import type { PrismaClient } from '@growthlog/db';
import {
  addCollaborator,
  changeRole,
  removeCollaborator,
  type CollaboratorData,
} from '@growthlog/db/draftCollaborator';

export class CollabService {
  constructor(
    private readonly db: PrismaClient,
  ) { }

  public async addCollaborator(data: CollaboratorData) {
    await addCollaborator(this.db, data);
  }

  public async changeRole(data: CollaboratorData) {
    await changeRole(this.db, data);
  }

  public async removeCollaborator(data: Omit<CollaboratorData, 'role'>) {
    await removeCollaborator(this.db, data);
  }
}

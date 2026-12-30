import type { PrismaClient } from '@growthlog/db';
import {
  createDraft,
  list,
  getDraft,
  rename,
  softDelete,
  listDeleted,
  restore,
  type DraftState,
  type AccessCheckData,
  type RenameData,
} from '@growthlog/db/draft';
import {
  addCollaborator,
  changeRole,
  removeCollaborator,
  type CollaboratorData,
} from '@growthlog/db/draftCollaborator';

interface GetDraftData {
  userId: string;
  state?: DraftState;
}

export class DraftService {
  constructor (
    private readonly db: PrismaClient,
  ) {}

  public async create(authorId: string) {
    return await createDraft(this.db, authorId);
  }

  public async getDrafts({ userId, state }: GetDraftData) {
    const drafts = await list(this.db, userId);

    if (state) {
      return drafts.filter((draft) => draft.state === state);
    }

    return drafts;
  }

  public async getDraft(data: AccessCheckData) {
    return await getDraft(this.db, data);
  }

  public async rename(data: RenameData) {
    return await rename(this.db, data);
  }

  public async delete(data: AccessCheckData) {
    await softDelete(this.db, data);
  }

  public async getDeleted(authorId: string) {
    return await listDeleted(this.db, authorId);
  }

  public async restore(data: AccessCheckData) {
    await restore(this.db, data);
  }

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

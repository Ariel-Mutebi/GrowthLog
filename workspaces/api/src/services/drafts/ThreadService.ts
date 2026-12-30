import type { PrismaClient } from '@growthlog/db';
import type { AccessCheckData } from '@growthlog/db/draft';
import {
  createThread,
  listThreads,
  getThread,
  reply,
  editComment,
  deleteComment,
  setResolved,
} from '@growthlog/db/draftComment';
import type {
  CreateThreadData,
  RequireThreadData,
  CreateReplyData,
  EditCommentData,
  DeleteCommentData,
} from '@growthlog/db/draftComment';

export class ThreadService {
  constructor (
    private readonly db: PrismaClient,
  ) {}

  public async createThread(data: CreateThreadData) {
    return createThread(this.db, data);
  }

  public async getThreads(data: AccessCheckData) {
    return listThreads(this.db, data);
  }

  public async getThread(data: RequireThreadData) {
    return getThread(this.db, data);
  }

  public async reply(data: CreateReplyData) {
    return reply(this.db, data);
  }

  public async editComment(data: EditCommentData) {
    return editComment(this.db, data);
  }

  public async deleteComment(data: DeleteCommentData) {
    return deleteComment(this.db, data);
  }

  public async resolveThread(data: RequireThreadData) {
    return setResolved(this.db, { ...data, resolved: true });
  }
}

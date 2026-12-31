import type { PrismaClient } from '@growthlog/db';
import {
  comment,
  reply,
  getComments,
  getReplies,
  likeComment,
  unlikeComment,
  editComment,
  deleteComment,
} from '@growthlog/db/postComment';
import type {
  CreateCommentData,
  CreateReplyData,
  LikeData,
  EditData,
  DeleteCommentData,
} from '@growthlog/db/postComment';

export class CommentService {
  constructor(private readonly db: PrismaClient) { }

  public async comment(data: CreateCommentData) {
    return comment(this.db, data);
  }

  public async reply(data: CreateReplyData) {
    return reply(this.db, data);
  }

  public async getComments(postId: string) {
    return getComments(this.db, postId);
  }

  public async getReplies(parentId: string) {
    return getReplies(this.db, parentId);
  }

  public async like(data: LikeData) {
    return likeComment(this.db, data);
  }

  public async unlike(data: LikeData) {
    return unlikeComment(this.db, data);
  }

  public async edit(data: EditData) {
    return editComment(this.db, data);
  }

  public async delete(data: DeleteCommentData) {
    return deleteComment(this.db, data);
  }
}

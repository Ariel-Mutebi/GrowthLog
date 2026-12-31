import type { PrismaClient } from '../types.js';
import { NotFound } from '../errors.js';

export interface CreateCommentData {
  text: string;
  postId: string;
  commenterId: string;
}

interface CommentData extends CreateCommentData {
  id: string;
  createdAt: Date;
  updatedAt: Date;
}

const COMMENT_FIELDS = ['id', 'postId', 'commenterId', 'text', 'createdAt', 'updatedAt'] as const;

/** Comment on a post. */
export async function comment(db: PrismaClient, data: CreateCommentData): Promise<CommentData> {
  const post = await db.orm.public.Post
    .where({ id: data.postId })
    .select('id')
    .first();

  if (!post) throw new NotFound();

  return await db.orm.public.Comment
    .select(...COMMENT_FIELDS)
    .create(data);
}

export interface CreateReplyData extends CreateCommentData {
  parentId: string;
}

/** Reply to a comment. Maximum depth of one level. */
export async function reply(db: PrismaClient, data: CreateReplyData): Promise<CommentData> {
  const parent = await db.orm.public.Comment
    .where({ id: data.parentId })
    .select('id')
    .include('parent', (parent) => parent.select('id'))
    .first();

  if (!parent) throw new NotFound();

  if (parent.parent?.id) {
    data.parentId = parent.parent.id;
  }

  return await db.orm.public.Comment
    .select(...COMMENT_FIELDS)
    .create(data);
}

interface CommentWithCountData extends CommentData {
  likes: number;
  replies: number;
}

/** Get comments of a post. */
export async function getComments(db: PrismaClient, postId: string): Promise<CommentWithCountData[]> {
  return await db.orm.public.Comment
    .where({ postId })
    .select(...COMMENT_FIELDS)
    .include('likes', (likes) => likes.count())
    .include('replies', (replies) => replies.count())
    .all();
}

/** Get replies of a comment. */
export async function getReplies(db: PrismaClient, parentId: string): Promise<CommentData[]> {
  return await db.orm.public.Comment
    .where({ parentId })
    .select(...COMMENT_FIELDS)
    .all();
}

export interface LikeData {
  userId: string;
  commentId: string;
}

/** Like a comment/reply. */
export async function likeComment(db: PrismaClient, data: LikeData): Promise<void> {
  await db.orm.public.CommentLike.create(data);
}

/** Remove your like from a comment/reply. */
export async function unlikeComment(db: PrismaClient, data: LikeData): Promise<void> {
  await db.orm.public.CommentLike.where(data).deleteFirst();
}

export interface EditData {
  text: string;
  userId: string;
  postId: string;
  commentId: string;
}

/** Edit your own comment/reply */
export async function editComment(db: PrismaClient, data: EditData): Promise<void> {
  const { text, userId, postId, commentId } = data;

  const comment = await db.orm.public.Comment
    .where({
      id: commentId,
      postId,
      commenterId: userId,
    })
    .updateFirst({ text });

  if (!comment) throw new NotFound();
}

export interface DeleteCommentData {
  postId: string;
  commentId: string;
  commenterId: string;
}

/** Delete your own comment/reply. */
export async function deleteComment(db: PrismaClient, data: DeleteCommentData): Promise<void> {
  await db.orm.public.Comment
    .where(data)
    .deleteFirst();
}

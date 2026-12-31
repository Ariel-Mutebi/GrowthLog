import type { FastifySchema } from 'fastify';
import { Type } from '@sinclair/typebox';
import { CUID } from './shared/outputs.js';
import { security } from './shared/constants.js';
import {
  BadRequest,
  InternalServerError,
  NotFound,
  RateLimited,
  Unauthorised,
} from './shared/responses.js';
import { SerializableDate } from './shared/date.js';

const tags = ['Comments'];

const CommentData = Type.Object({
  id: CUID,
  postId: CUID,
  commenterId: CUID,
  text: Type.String(),
  createdAt: SerializableDate,
  updatedAt: SerializableDate,
});

export const Comment = {
  summary: 'Comment',
  description: 'Comment on a public post',
  tags,
  security,
  params: Type.Object({
    postId: CUID,
  }),
  body: Type.Object({
    text: Type.String(),
  }),
  response: {
    201: CommentData,
    400: BadRequest,
    401: Unauthorised,
    404: NotFound,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const Reply = {
  summary: 'Reply',
  description: 'Reply to a comment on a public post',
  tags,
  security,
  params: Type.Object({
    postId: CUID,
    commentId: CUID,
  }),
  body: Type.Object({
    text: Type.String(),
  }),
  response: {
    201: CommentData,
    400: BadRequest,
    401: Unauthorised,
    404: NotFound,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

const CommentWithCountData = Type.Union([
  CommentData,
  Type.Object({
    likes: Type.Integer(),
    replies: Type.Integer(),
  }),
]);

export const GetComments = {
  summary: 'Get comments',
  description: 'Get comments on a public post',
  tags,
  params: Type.Object({
    postId: CUID,
  }),
  response: {
    200: Type.Array(CommentWithCountData),
    404: NotFound,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const GetReplies = {
  summary: 'Get replies',
  description: 'Get replies to a comment',
  tags,
  params: Type.Object({
    postId: CUID,
    commentId: CUID,
  }),
  response: {
    200: Type.Array(CommentWithCountData),
    404: NotFound,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const LikeComment = {
  summary: 'Like comment',
  description: 'Like a comment',
  tags,
  security,
  params: Type.Object({
    postId: CUID,
    commentId: CUID,
  }),
  response: {
    204: Type.Null(),
    401: Unauthorised,
    404: NotFound,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const UnlikeComment = {
  summary: 'Unlike comment',
  description: 'Remove your like from a comment',
  tags,
  security,
  params: Type.Object({
    postId: CUID,
    commentId: CUID,
  }),
  response: {
    204: Type.Null(),
    401: Unauthorised,
    404: NotFound,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const EditComment = {
  summary: 'Edit comment',
  description: 'Edit your comment\'s text',
  tags,
  security,
  params: Type.Object({
    postId: CUID,
    commentId: CUID,
  }),
  body: Type.Object({
    text: Type.String(),
  }),
  response: {
    204: Type.Null(),
    401: Unauthorised,
    404: NotFound,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const DeleteComment = {
  summary: 'Delete comment',
  description: 'Delete your own comment',
  tags,
  security,
  params: Type.Object({
    postId: CUID,
    commentId: CUID,
  }),
  response: {
    204: Type.Null(),
    401: Unauthorised,
    404: NotFound,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

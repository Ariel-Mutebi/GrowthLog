import type { FastifySchema } from 'fastify';
import { Type } from '@sinclair/typebox';
import { CUID } from './shared/outputs.js';
import { security } from './shared/constants.js';
import { InternalServerError, NotFound, RateLimited, Unauthorised } from './shared/responses.js';

const tags = ['Likes'];

export const LikePost = {
  summary: 'Like',
  description: 'Like a post',
  tags,
  security,
  params: Type.Object({
    postId: CUID,
  }),
  response: {
    204: Type.Null(),
    401: Unauthorised,
    404: NotFound,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const UnlikePost = {
  summary: 'Unlike',
  description: 'Remove your like from a post',
  tags,
  security,
  params: Type.Object({
    postId: CUID,
  }),
  response: {
    204: Type.Null(),
    401: Unauthorised,
    404: NotFound,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;


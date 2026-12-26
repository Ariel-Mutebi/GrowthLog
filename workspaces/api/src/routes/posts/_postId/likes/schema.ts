import type { FastifySchema } from 'fastify';
import { Type } from '@sinclair/typebox';
import { CUID } from '@/schema/shared/inputs.js';
import { security } from '@/schema/shared/constants.js';
import { generalErrorResponses, NotFound } from '@/schema/shared/responses.js';

const tags = ['Post', 'Likes'];
const params = Type.Object({ postId: CUID });

export const LikePost = {
  summary: 'Like post',
  description: 'Idempotently likes a post',
  security,
  tags,
  params,
  response: {
    204: Type.Null(),
    404: NotFound,
    ...generalErrorResponses,
  },
} satisfies FastifySchema;

export const UnlikePost = {
  summary: 'Unlike post',
  description: 'Remove your like from a post',
  security,
  tags,
  params,
  response: {
    204: Type.Null(),
    ...generalErrorResponses,
  },
} satisfies FastifySchema;

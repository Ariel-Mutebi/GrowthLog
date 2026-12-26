import { Type } from '@sinclair/typebox';
import type { FastifySchema } from 'fastify';
import { CUID } from '@/schema/shared/inputs.js';
import { security } from '../../schema/shared/constants.js';
import { PublicUserObject } from '../../schema/users.js';
import { BadRequest, NotFound, Unauthorised, generalErrorResponses } from '../../schema/shared/responses.js';

const tags = ['Followers'];

export const Follow = {
  summary: 'Follow',
  description: 'Follow the user with the given userId',
  tags,
  security,
  params: Type.Object({
    userId: CUID,
  }),
  response: {
    204: Type.Null(),
    401: Unauthorised,
    400: BadRequest,
    404: NotFound,
    ...generalErrorResponses,
  },
} satisfies FastifySchema;

export const Unfollow = {
  summary: 'Unfollow',
  description: 'Unfollows the user with the given userId',
  tags,
  security,
  params: Type.Object({
    userId: CUID,
  }),
  response: {
    204: Type.Null(),
    401: Unauthorised,
    ...generalErrorResponses,
  },
} satisfies FastifySchema;

export const GetFollowers = {
  summary: 'Get followers',
  description: 'Get a list of the followers of a user',
  params: Type.Object({
    userId: CUID,
  }),
  tags,
  response: {
    200: Type.Array(PublicUserObject),
    ...generalErrorResponses,
  },
} satisfies FastifySchema;

export const GetFollowing = {
  summary: 'Get following',
  description: 'Get a list of who a user follows',
  params: Type.Object({
    userId: CUID,
  }),
  tags,
  response: {
    200: Type.Array(PublicUserObject),
    ...generalErrorResponses,
  },
} satisfies FastifySchema;

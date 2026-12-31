import type { FastifySchema } from 'fastify';
import { Type } from '@sinclair/typebox';
import { CUID } from './shared/outputs.js';
import { security } from './shared/constants.js';
import {
  InternalServerError,
  NotFound,
  RateLimited,
  Unauthorised,
} from './shared/responses.js';
import { ListedPost } from './post.js';
import { NameInput, Username } from './shared/inputs.js';

const tags = ['Social'];

export const Follow = {
  summary: 'Follow',
  description: 'Follow a user',
  tags,
  security,
  params: Type.Object({
    userId: CUID,
  }),
  response: {
    204: Type.Null(),
    401: Unauthorised,
    404: NotFound,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const Unfollow = {
  summary: 'Unfollow',
  description: 'Unfollow a user',
  tags,
  security,
  params: Type.Object({
    userId: CUID,
  }),
  response: {
    204: Type.Null(),
    401: Unauthorised,
    404: NotFound,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

const Profile = Type.Object({
  id: CUID,
  forename: NameInput,
  surname: NameInput,
  posts: Type.Array(ListedPost),
  bio: Type.Union([Type.String(), Type.Null()]),
  avatarKey: Type.Union([Type.String(), Type.Undefined()]),
});

export const GetProfile = {
  summary: 'Get profile',
  description: 'Get a user\'s public profile',
  tags,
  params: Type.Object({
    username: Username,
  }),
  response: {
    200: Profile,
    404: NotFound,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

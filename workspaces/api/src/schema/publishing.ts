import { Type } from '@sinclair/typebox';
import type { FastifySchema } from 'fastify';
import { security } from './shared/constants.js';
import {
  Forbidden,
  InternalServerError,
  NotFound,
  RateLimited,
  Unauthorised,
} from './shared/responses.js';
import { CUID, Slug } from './shared/outputs.js';
import { Hook, Title } from './shared/inputs.js';

const tags = ['Publishing'];

const PrepublishData = Type.Object({
  slug: Slug,
  title: Title,
  hook: Hook,
});

export const Prepublish = {
  summary: 'Prepublish',
  description: 'Get sensible defaults for publishing a draft',
  tags,
  security,
  params: Type.Object({
    draftId: CUID,
  }),
  response: {
    200: PrepublishData,
    401: Unauthorised,
    404: NotFound,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const Publish = {
  summary: 'Publish',
  description: 'Make a snapshot of the draft public',
  tags,
  security,
  params: Type.Object({
    draftId: CUID,
  }),
  body: PrepublishData,
  response: {
    201: Type.Object({ slug: Slug }),
    401: Unauthorised,
    403: Forbidden,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const Unpublish = {
  summary: 'Unpublish',
  description: 'Make a draft private to you and your collaborators again',
  tags,
  security,
  params: Type.Object({
    draftId: CUID,
  }),
  response: {
    204: Type.Null(),
    401: Unauthorised,
    403: Forbidden,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

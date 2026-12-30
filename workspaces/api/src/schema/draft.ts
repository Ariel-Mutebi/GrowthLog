import type { FastifySchema } from 'fastify';
import { Type } from '@sinclair/typebox';
import { CUID, NullableString } from './shared/outputs.js';
import { security } from './shared/constants.js';
import { SerializableDate } from './shared/date.js';
import {
  BadRequest,
  Forbidden,
  InternalServerError,
  NotFound,
  RateLimited,
  Unauthorised,
} from './shared/responses.js';
import { Title } from './shared/inputs.js';

const DraftIdentifier = Type.Object({
  id: CUID,
  title: NullableString,
});

const DraftState = Type.Union([
  Type.Literal('private'),
  Type.Literal('shared'),
  Type.Literal('posted'),
]);

const DraftListing = Type.Union([
  DraftIdentifier,
  Type.Object({
    state: DraftState,
    updatedAt: SerializableDate,
  }),
]);

const tags = ['Drafts'];

export const CreateDraft = {
  summary: 'Create draft',
  description: 'Creates a private, untitled draft',
  tags,
  security,
  response: {
    201: DraftIdentifier,
    401: Unauthorised,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const GetDrafts = {
  summary: 'Get drafts',
  description: 'Get a list of your drafts, filtered and sorted',
  tags,
  security,
  querystring: Type.Object({
    state: Type.Optional(DraftState),
  }),
  response: {
    200: Type.Array(DraftListing),
    401: Unauthorised,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const GetDraft = {
  summary: 'Get draft',
  description: 'Get your draft\'s id and title',
  tags,
  security,
  params: Type.Object({
    draftId: CUID,
  }),
  response: {
    200: DraftIdentifier,
    401: Unauthorised,
    404: NotFound,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const Rename = {
  summary: 'Rename',
  description: 'Update your draft\'s title',
  tags,
  security,
  params: Type.Object({
    draftId: CUID,
  }),
  body: Type.Object({
    title: Title,
  }),
  response: {
    200: DraftIdentifier,
    400: BadRequest,
    401: Unauthorised,
    403: Forbidden,
    404: NotFound,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const DeleteDraft = {
  summary: 'Delete draft',
  description: 'Soft-delete your draft',
  tags,
  security,
  params: Type.Object({
    draftId: CUID,
  }),
  response: {
    204: Type.Null(),
    401: Unauthorised,
    403: Forbidden,
    404: NotFound,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

const Deleted = Type.Union([
  DraftIdentifier,
  Type.Object({
    deletedAt: SerializableDate,
  }),
]);

export const GetDeleted = {
  summary: 'Get deleted',
  description: 'Get soft-deleted drafts',
  tags,
  security,
  response: {
    200: Type.Array(Deleted),
    401: Unauthorised,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const Restore = {
  summary: 'Restore',
  description: 'Restore a soft-deleted draft',
  tags,
  security,
  params: Type.Object({
    draftId: CUID,
  }),
  response: {
    204: Type.Null(),
    401: Unauthorised,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

import type { FastifySchema } from 'fastify';
import { Type } from '@sinclair/typebox';
import { security } from './shared/constants.js';
import { CUID, Identity } from './shared/outputs.js';
import {
  BadRequest,
  Forbidden,
  InternalServerError,
  NotFound,
  RateLimited,
  Unauthorised,
} from './shared/responses.js';
import { OptionalDate, SerializableDate } from './shared/date.js';
import { NameInput } from './shared/inputs.js';

const tags = ['Threads'];

const YjsId = Type.Object({
  client: Type.Number(),
  clock: Type.Number(),
});

const AnchorJson = Type.Partial(Type.Object({
  type: YjsId,
  tname: Type.String(),
  item: YjsId,
  assoc: Type.Number(),
}));

export const CreateThread = {
  summary: 'Create thread',
  description: 'Create a comment thread discussing a selection in a draft',
  tags,
  security,
  params: Type.Object({
    draftId: CUID,
  }),
  body: Type.Object({
    anchorStart: AnchorJson,
    anchorEnd: AnchorJson,
    quotedText: Type.String(),
    text: Type.String(),
  }),
  response: {
    201: Identity,
    400: BadRequest,
    401: Unauthorised,
    403: Forbidden,
    404: NotFound,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

const Commenter = Type.Object({
  id: CUID,
  forename: NameInput,
  surname: NameInput,
  avatarKey: Type.Union([Type.String(), Type.Undefined()]),
});

const Comment = Type.Object({
  id: CUID,
  text: Type.String(),
  createdAt: SerializableDate,
  updatedAt: SerializableDate,
  commenter: Commenter,
});

const Thread = Type.Object({
  id: CUID,
  anchorStart: AnchorJson,
  anchorEnd: AnchorJson,
  quotedText: Type.String(),
  resolvedAt: OptionalDate,
  createdAt: SerializableDate,
  comments: Type.Array(Comment),
});

export const GetThreads = {
  summary: 'Get threads',
  description: 'Get all the threads in a draft',
  tags,
  security,
  params: Type.Object({
    draftId: CUID,
  }),
  response: {
    200: Type.Array(Thread),
    401: Unauthorised,
    403: Forbidden,
    404: NotFound,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const GetThread = {
  summary: 'Get thread',
  description: 'Get a thread and its comments',
  tags,
  security,
  params: Type.Object({
    draftId: CUID,
    threadId: CUID,
  }),
  response: {
    200: Thread,
    401: Unauthorised,
    403: Forbidden,
    404: NotFound,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const Reply = {
  summary: 'Thread reply',
  description: 'Add a comment to a thread',
  tags,
  security,
  params: Type.Object({
    draftId: CUID,
    threadId: CUID,
  }),
  body: Type.Object({
    text: Type.String(),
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

export const EditComment = {
  summary: 'Edit',
  description: 'Edit a draft comment',
  tags,
  security,
  params: Type.Object({
    draftId: CUID,
    threadId: CUID,
    commentId: CUID,
  }),
  body: Type.Object({
    text: Type.String(),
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

export const DeleteComment = {
  summary: 'Delete comment',
  description: 'Delete a draft comment',
  tags,
  security,
  params: Type.Object({
    draftId: CUID,
    threadId: CUID,
    commentId: CUID,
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

export const MarkResolved = {
  summary: 'Mark resolved',
  description: 'Mark a draft thread as resolved',
  tags,
  security,
  params: Type.Object({
    draftId: CUID,
    threadId: CUID,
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

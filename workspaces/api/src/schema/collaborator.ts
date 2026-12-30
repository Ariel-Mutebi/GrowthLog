import type { FastifySchema } from 'fastify';
import { Type } from '@sinclair/typebox';
import { security } from './shared/constants.js';
import { CUID } from './shared/outputs.js';
import {
  BadRequest,
  Forbidden,
  InternalServerError,
  NotFound,
  RateLimited,
  Unauthorised,
} from './shared/responses.js';

const tags = ['Collaborators'];

const Role = Type.Union([
  Type.Literal('READER'),
  Type.Literal('COMMENTER'),
  Type.Literal('EDITOR'),
]);

export const AddCollaborator = {
  summary: 'Add collaborator',
  description: 'Add a collaborator to a draft you authored',
  tags,
  security,
  params: Type.Object({
    draftId: CUID,
  }),
  body: Type.Object({
    collaboratorId: CUID,
    role: Role,
  }),
  response: {
    204: Type.Null(),
    400: BadRequest,
    401: Unauthorised,
    403: Forbidden,
    404: NotFound,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const ChangeRole = {
  summary: 'Change role',
  description: 'Change a collaborator\'s role in a draft you authored',
  tags,
  security,
  params: Type.Object({
    draftId: CUID,
    collaboratorId: CUID,
  }),
  body: Type.Object({
    role: Role,
  }),
  response: {
    204: Type.Null(),
    400: BadRequest,
    401: Unauthorised,
    403: Forbidden,
    404: NotFound,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const RemoveCollaborator = {
  summary: 'Remove collaborator',
  description: 'Revoke a collaborator\'s access to a draft you authored',
  params: Type.Object({
    draftId: CUID,
    collaboratorId: CUID,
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

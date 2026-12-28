import type { FastifySchema } from 'fastify';
import { Type } from '@sinclair/typebox';
import { Email, Password } from './shared/inputs.js';
import { Identifier } from './shared/outputs.js';
import { BadRequest, InternalServerError, RateLimited, Unauthorised, Gone, Locked } from './shared/responses.js';

export const Login = {
  summary: 'Log in',
  description: 'Authenticates with email and password and opens a session.',
  tags: ['Sessions'],
  body: Type.Object({
    email: Email,
    password: Password,
  }),
  response: {
    200: Identifier,
    400: BadRequest,
    401: Unauthorised,
    410: Gone,
    423: Locked,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const Logout = {
  summary: 'Log out',
  description: 'Destroys the current session.',
  tags: ['Sessions'],
  security: [{ session: [] }],
  response: {
    204: Type.Null(),
    401: Unauthorised,
    500: InternalServerError,
  },
} satisfies FastifySchema;

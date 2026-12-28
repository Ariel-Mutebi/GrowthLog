import { Type } from '@sinclair/typebox';
import type { FastifySchema } from 'fastify';
import { security } from './shared/constants.js';
import { Identifier } from './shared/outputs.js';
import { BioInput, Code, Email, NameInput, Password, Username } from './shared/inputs.js';
import { BadRequest, Conflict, RateLimited, InternalServerError, Unauthorised, Forbidden } from './shared/responses.js';
import { OptionalDate } from './shared/date.js';

const tags = ['Account'];

const SignUpBody = Type.Object({
  forename: NameInput,
  surname: NameInput,
  email: Email,
  password: Password,
});

export const Register = {
  summary: 'Register',
  description: 'Creates a user account and opens a session. One request per IP per day.',
  tags,
  body: SignUpBody,
  response: {
    201: Identifier,
    400: BadRequest,
    409: Conflict,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const RequestEmailVerification = {
  summary: 'Request email verification',
  description: 'Send a six-digit code to your email.',
  tags,
  security,
  response: {
    204: Type.Null(),
    401: Unauthorised,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const VerifyEmail = {
  summary: 'Verify email',
  description: 'Check your email verification code, verify your email if it\'s right.',
  body: Type.Object({ code: Code }),
  tags,
  security,
  // No Unauthorised, so a user verify their email when they click on the link on another device.
  response: {
    204: Type.Null(),
    400: BadRequest,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const GetAvatar = {
  summary: 'Get avatar',
  description: 'Get your account\'s profile picture',
  tags,
  security,
  response: {
    200: Type.Object({
      key: Type.String(),
    }),
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

const Profile = Type.Object({
  forename: NameInput,
  surname: NameInput,
  username: Username,
  bio: BioInput,
});

export const GetSettings = {
  summary: 'Get settings',
  description: 'Get your account\'s settings',
  tags,
  security,
  response: {
    200: Type.Union([
      Profile,
      Type.Object({
        email: Email,
        sessionsRevokedAt: OptionalDate,
      }),
    ]),
    401: Unauthorised,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const UpdateProfile = {
  summary: 'Update profile',
  description: 'Update your public profile, except for the avatar (handled through images API).',
  body: Profile,
  tags,
  security,
  response: {
    204: Type.Null(),
    400: BadRequest,
    401: Unauthorised,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const RequestEmailChange = {
  summary: 'Request email change',
  description: 'Send a confirmation link to a new email.',
  tags,
  security,
  body: Type.Object({
    newEmail: Email,
    currentPassword: Password,
  }),
  response: {
    204: Type.Null(),
    400: BadRequest,
    401: Unauthorised,
    403: Forbidden,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const ChangePassword = {
  summary: 'Change password',
  description: 'Change your account\'s password.',
  tags,
  security,
  body: Type.Object({
    currentPassword: Password,
    newPassword: Password,
  }),
  response: {
    204: Type.Null(),
    400: BadRequest,
    401: Unauthorised,
    403: Forbidden,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const RequestPasswordReset = {
  summary: 'Request password reset',
  description: 'Send a password reset link to your email.',
  body: Type.Object({
    currentPassword: Password,
  }),
  tags,
  security,
  response: {
    204: Type.Null(),
    400: BadRequest,
    401: Unauthorised,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const ResetPassword = {
  summary: 'Reset password',
  description: 'Reset the password that the user forgot.',
  tags,
  security,
  body: Type.Object({
    code: Code,
    newPassword: Password,
  }),
  // No Unauthorised, same reason as in VerifyEmail.
  response: {
    204: Type.Null(),
    400: BadRequest,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const DeleteAccount = {
  summary: 'Delete account',
  description: 'Delete your account, signing you out.',
  tags,
  security,
  body: Type.Object({
    currentPassword: Password,
  }),
  response: {
    204: Type.Null(),
    400: BadRequest,
    401: Unauthorised,
    403: Forbidden,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

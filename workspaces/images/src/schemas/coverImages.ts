import { Type } from '@sinclair/typebox';
import type { FastifySchema } from 'fastify';
import { CUID, headers } from './shared/headers.js';
import { RequestUploadBody } from './shared/bodies.js';
import { ConfirmResponse, NotFound, RequestUploadResponse } from './shared/responses.js';

export const RequestUpload = {
  summary: 'Request post cover image upload',
  description: 'Returns the image ID and a presigned PUT URL to object storage',
  headers,
  params: Type.Object({
    postId: CUID,
  }),
  body: RequestUploadBody,
  response: {
    ...RequestUploadResponse,
    404: NotFound,
  },
} satisfies FastifySchema;

export const Confirm = {
  summary: 'Confirm post cover image upload',
  description: 'Checks if the uploaded object follows the rules and updates the image status',
  headers,
  params: Type.Object({
    postId: CUID,
    imageId: CUID,
  }),
  response: {
    ...ConfirmResponse,
    404: NotFound,
  },
} satisfies FastifySchema;

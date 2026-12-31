import type { FastifySchema } from 'fastify';
import { Type } from '@sinclair/typebox';
import { CUID, Slug } from './shared/outputs.js';
import { Hook, NameInput, Title, Username } from './shared/inputs.js';
import { SerializableDate } from './shared/date.js';
import { InternalServerError, NotFound, RateLimited } from './shared/responses.js';

const tags = ['Posts'];

export const ListedPost = Type.Object({
  slug: Slug,
  title: Title,
  hook: Hook,
  publishedAt: SerializableDate,
  readingTime: Type.Integer(),
  coverKey: Type.Union([Type.String(), Type.Undefined()]),
});

export const Author = Type.Object({
  id: CUID,
  forename: NameInput,
  surname: NameInput,
  username: Username,
});

export const PreviewData = Type.Union([
  ListedPost,
  Type.Object({ author: Author }),
]);

export const GetFeed = {
  summary: 'Get feed',
  description: 'Get a feed of the latest posts',
  tags,
  response: {
    200: Type.Array(PreviewData),
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

const ReadData = Type.Object({
  id: CUID,
  title: Title,
  html: Type.String(),
  author: Author,
  publishedAt: SerializableDate,
  readingTime: Type.Integer(),
  likes: Type.Integer(),
  comments: Type.Integer(),
});

export const ReadPost = {
  summary: 'Read post',
  description: 'Read the contents of a post',
  tags,
  params: Type.Object({
    slug: Slug,
  }),
  response: {
    200: ReadData,
    404: NotFound,
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

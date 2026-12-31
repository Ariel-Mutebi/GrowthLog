import type { FastifySchema } from 'fastify';
import { Type } from '@sinclair/typebox';
import { CUID } from './shared/outputs.js';
import { Author, PreviewData } from './post.js';
import { InternalServerError, RateLimited } from './shared/responses.js';

const tags = ['Search'];
const querystring = Type.Object({
  term: Type.String(),
});

export const AuthorSearch = {
  summary: 'Author search',
  description: 'Find authors by keyword search over their names',
  tags,
  querystring,
  response: {
    200: Type.Array(Author),
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const SimilarPosts = {
  summary: 'Similar posts',
  description: 'Find posts similar to this one to read next',
  tags,
  params: Type.Object({
    postId: CUID,
  }),
  response: {
    200: Type.Array(PreviewData),
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

export const PostSearch = {
  summary: 'Search posts',
  description: 'Search posts, showing the most relevant passage to the search',
  tags,
  querystring,
  response: {
    200: Type.Array(PreviewData),
    429: RateLimited,
    500: InternalServerError,
  },
} satisfies FastifySchema;

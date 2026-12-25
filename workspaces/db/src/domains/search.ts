import type { PrismaClient } from '../types.js';
import { and, or } from '@prisma/orm-postgres/orm-client';

interface AuthorSearch {
  term: string;
  limit: number;
}

interface AuthorResult {
  id: string;
  username: string;
  forename: string;
  surname: string;
  bio: string | null;
}

const MAX_WORDS = 5;

/** Escapes LIKE wildcards so user input matches literally. */
function containsPattern(word: string): string {
  return `%${word.replace(/[\\%_]/g, '\\$&')}%`;
}

/** Find authors based on keyword search. */
export async function authorSearch(db: PrismaClient, data: AuthorSearch): Promise<AuthorResult[]> {
  const words = data.term.trim().split(/\s+/).filter(Boolean).slice(0, MAX_WORDS);

  if (words.length === 0) {
    return [];
  }

  const patterns = words.map(containsPattern);
  
  return await db.orm.public.User
    .where((u) => u.deletedAt.isNull())
    .where((u) =>
      and(
        ...patterns.map((pattern) =>
          or(
            u.username.ilike(pattern),
            u.forename.ilike(pattern),
            u.surname.ilike(pattern),
            u.bio.ilike(pattern),
          ),
        ),
      ),
    )
    .select('id', 'username', 'forename', 'surname', 'bio')
    .orderBy((u) => u.username.asc())
    .limit(data.limit)
    .all();
}

interface Seed {
  postId: string;
  limit: number;
}

/** Ids of posts closest to the given post, nearest first. */
export async function findSimilarPosts(db: PrismaClient, data: Seed): Promise<{ id: string }[]> {
  const { postId, limit } = data;

  const source = await db.orm.public.PostEmbedding
    .select('embedding', 'modelVersion')
    .where({ postId })
    .first();

  if (!source?.embedding || !source.modelVersion) {
    return [];
  }

  const plan = await db.sql.public.PostEmbedding.as('e')
    .innerJoin(db.sql.public.Post.as('p'), (f, fns) => fns.eq(f.e.postId, f.p.id))
    .innerJoin(db.sql.public.Draft.as('d'), (f, fns) => fns.eq(f.p.draftId, f.d.id))
    .innerJoin(db.sql.public.User.as('u'), (f, fns) => fns.eq(f.p.authorId, f.u.id))
    .select((f) => ({ id: f.e.postId }))
    .where((f, fns) =>
      fns.and(
        fns.ne(f.e.postId, postId),
        fns.ne(f.e.embedding, null),
        fns.eq(f.e.modelVersion, source.modelVersion),
        fns.eq(f.d.deletedAt, null),
        fns.eq(f.u.deletedAt, null),
      ),
    )
    .orderBy((f, fns) => fns.cosineDistance(f.e.embedding, source.embedding), { direction: 'asc' })
    .limit(limit)
    .build();

  return db.query(plan);
}

interface SearchData {
  embedding: number[];
  modelVersion: string;
  limit: number;
}

interface SearchResult {
  id: string;
  passage: string;
  startOffset: number;
  endOffset: number;
}

const CHUNKS_PER_POST = 5;

/** Ids of posts ranked by their closest chunk, with the relevant passage. */
export async function searchPosts(db: PrismaClient, data: SearchData): Promise<SearchResult[]> {
  const { embedding, modelVersion, limit } = data;

  const plan = db.sql.public.PostChunk.as('c')
    .innerJoin(db.sql.public.Post.as('p'), (f, fns) => fns.eq(f.c.postId, f.p.id))
    .innerJoin(db.sql.public.Draft.as('d'), (f, fns) => fns.eq(f.p.draftId, f.d.id))
    .innerJoin(db.sql.public.User.as('u'), (f, fns) => fns.eq(f.p.authorId, f.u.id))
    .select((f) => ({
      id: f.c.postId,
      passage: f.c.text,
      startOffset: f.c.startOffset,
      endOffset: f.c.endOffset,
    }))
    .where((f, fns) =>
      fns.and(
        fns.eq(f.c.modelVersion, modelVersion),
        fns.eq(f.d.deletedAt, null),
        fns.eq(f.u.deletedAt, null),
      ),
    )
    .orderBy((f, fns) => fns.cosineDistance(f.c.embedding, embedding), { direction: 'asc' })
    .limit(limit * CHUNKS_PER_POST)
    .build();

  const rows = await db.query(plan);
  const best = new Map<string, (typeof rows)[number]>();

  for (const row of rows) {
    if (!best.has(row.id)) {
      best.set(row.id, row);
    }
  }

  return [...best.values()].slice(0, limit);
}

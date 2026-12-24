import type { PrismaClient } from '../types.js';

interface Bounds {
  postId: string;
  limit: number;
}

interface SimilarPost {
  postId: string;
  distance: number;
}

/** Ids of posts closest to the given post, nearest first. */
export async function findSimilarPosts(db: PrismaClient, data: Bounds): Promise<SimilarPost[]> {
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
    .select((f, fns) => ({
      postId: f.e.postId,
      distance: fns.cosineDistance(f.e.embedding, source.embedding),
    }))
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

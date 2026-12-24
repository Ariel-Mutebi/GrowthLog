import type { PrismaClient } from '../types.js';
import { getAccess, atLeast } from './draft.js';
import { Unauthorised, NotFound } from '../errors.js';

interface PublishData {
  draftId: string;
  userId: string;
  slug: string;
  title: string;
  hook: string;
  html: string;
  readingTime: number;
}

interface PostData {
  id: string;
  slug: string;
}

/** Publish a snapshot of a draft. Idempotent, so can be used for republishing. */
export async function publishDraft(db: PrismaClient, data: PublishData): Promise<PostData> {
  const { draftId, userId, ...other } = data;

  const access = await getAccess(db, { draftId, userId });
  if (!atLeast(access, 'AUTHOR')) throw new Unauthorised();

  const post = await db.orm.public.Post
    .select('id', 'slug')
    .upsert({
      create: {
        ...other,
        draftId,
        authorId: userId,
        publishedAt: new Date(),
      },
      update: other,
      conflictOn: { draftId },
    });

  // Copy draft images to post, so that if they're later removed from the draft
  // they don't look like they're orphaned and get deleted by a background job.
  const draftImages = await db.orm.public.DraftImage
    .where({ draftId })
    .select('imageId')
    .all();

  await db.orm.public.PostImage.createAll(
    draftImages.map(({ imageId }) => ({
      imageId,
      postId: post.id,
    })),
  );

  return post;
}

interface UnpublishData {
  userId: string;
  postId: string;
}

/** Unpublish a post. */
export async function unpublish(db: PrismaClient, data: UnpublishData): Promise<void> {
  const { userId, postId } = data;

  await db.orm.public.Post
    .where({
      id: postId,
      authorId: userId,
    })
    .deleteFirst();
}

interface Author {
  id: string;
  forename: string;
  surname: string;
}

interface PreviewData {
  slug: string;
  title: string;
  hook: string;
  author: Author;
  coverKey: string;
  publishedAt: Date;
  readingTime: number;
}

/** Get data to show on a post's card. */
export async function preview(db: PrismaClient, id: string): Promise<PreviewData> {
  const post = await db.orm.public.Post
    .where({ id })
    .select('slug', 'title', 'hook', 'readingTime', 'publishedAt')
    .include('author', (author) => author.select('id', 'forename', 'surname'))
    .include('cover', (cover) => cover.include('image', (image) => image.select('key')))
    .first();

  if (!post) throw new NotFound();

  const { author, cover, ...rest } = post;

  if (!author || !cover?.image) throw new NotFound();

  return {
    ...rest,
    author,
    coverKey: cover.image.key,
  };
}

interface ReadData {
  id: string;
  title: string;
  html: string;
  author: Author;
  publishedAt: Date;
  readingTime: number;
}

/** Get a post's contents. */
export async function read(db: PrismaClient, slug: string): Promise<ReadData> {
  const post = await db.orm.public.Post
    .where({ slug })
    .select('id', 'title', 'html', 'publishedAt', 'readingTime')
    .include('author', (author) => author.select('id', 'forename', 'surname'))
    .first();

  if (!post || !post.author) throw new NotFound();

  return { ...post, author: post.author };
}

interface NewChunk {
  position: number;
  text: string;
  startOffset: number;
  endOffset: number;
  contentHash: string;
  embedding: number[];
  modelVersion: string;
};

interface EmbeddingData {
  postId: string;
  chunks: NewChunk[];
  embedding: number[];
  modelVersion: string;
}

/** Stores a post's vector and chunks together, replacing any previous ones. */
export async function saveEmbedding(db: PrismaClient, data: EmbeddingData): Promise<void> {
  const { postId, embedding, modelVersion, chunks } = data;

  await db.transaction(async (tx) => {
    await tx.orm.public.PostEmbedding
      .upsert({
        create: {
          ...data,
          indexedAt: new Date(),
        },
        update: {
          embedding,
          modelVersion,
          indexedAt: new Date(),
        },
        conflictOn: { postId },
      });

    await tx.orm.public.PostChunk
      .where({ postId })
      .deleteAll();

    await tx.orm.public.PostChunk
      .createAll(chunks.map((chunk) => ({ ...chunk, postId })));
  });
}

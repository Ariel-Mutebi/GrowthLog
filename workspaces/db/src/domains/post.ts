import type { PrismaClient } from '../types.js';
import { NotFound } from '../errors.js';
import type { CollectionRowOf } from '@prisma/orm-postgres/orm-client';

export interface ListedPost {
  slug: string;
  title: string;
  hook: string;
  publishedAt: Date;
  readingTime: number;
  coverKey: string | undefined;
}

interface Author {
  id: string;
  forename: string;
  surname: string;
}

interface PreviewData extends ListedPost {
  author: Author;
}

/** The fields and relations a post card needs. */
const card = (db: PrismaClient) =>
  db.orm.public.Post.fragment((posts) =>
    posts
      .select('id', 'slug', 'title', 'hook', 'readingTime', 'publishedAt')
      .include('author', (author) => author.select('id', 'forename', 'surname'))
      .include('cover', (cover) => cover.include('image', (image) => image.select('key'))),
  );

type CardRow = CollectionRowOf<ReturnType<ReturnType<typeof card>>>;

/** Shape a row into card data, or null if it's missing an author or cover. */
function toPreview({ author, cover, ...rest }: CardRow): PreviewData | null {
  if (!author) return null;
  return { ...rest, author, coverKey: cover?.image?.key };
}

/** Get data to show on a post's card. */
export async function preview(db: PrismaClient, id: string): Promise<PreviewData> {
  const row = await db.orm.public.Post
    .where({ id })
    .with(card(db))
    .first();

  const data = row && toPreview(row);
  if (!data) throw new NotFound();

  return data;
}

/** Get cards for the most recently published posts. */
export async function latest(db: PrismaClient, limit = 20): Promise<PreviewData[]> {
  const rows = await db.orm.public.Post
    .where((post) => post.publishedAt.isNotNull())
    .orderBy([(post) => post.publishedAt.desc(), (post) => post.id.desc()])
    .limit(limit)
    .with(card(db))
    .all();

  return rows.map(toPreview).filter((data) => data !== null);
}

interface ReadData {
  id: string;
  title: string;
  html: string;
  author: Author;
  publishedAt: Date;
  readingTime: number;
  likes: number;
  comments: number;
}

/** Get a post's contents. */
export async function read(db: PrismaClient, slug: string): Promise<ReadData> {
  const post = await db.orm.public.Post
    .where({ slug })
    .select('id', 'title', 'html', 'publishedAt', 'readingTime')
    .include('author', (author) => author.select('id', 'forename', 'surname'))
    .include('likes', (likes) => likes.count())
    .include('comments', (comments) => comments.count())
    .first();

  if (!post || !post.author) throw new NotFound();

  return { ...post, author: post.author };
}

/** Just get a post's html. */
export async function getHtml(db: PrismaClient, id: string): Promise<string> {
  const post = await db.orm.public.Post
    .where({ id })
    .select('html')
    .first();

  if (!post?.html) throw new NotFound();

  return post.html;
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
          postId,
          embedding,
          modelVersion,
          indexedAt: new Date(),
        },
        update: {
          embedding,
          modelVersion,
          indexedAt: new Date(),
        },
        conflictOn: ['postId'],
      });

    await tx.orm.public.PostChunk
      .where({ postId })
      .deleteAll();

    await tx.orm.public.PostChunk
      .createAll(chunks.map((chunk) => ({ ...chunk, postId })));
  });
}

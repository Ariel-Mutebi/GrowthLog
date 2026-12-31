import type { PrismaClient } from '../types.js';
import { NotFound } from '../errors.js';

export interface ListedPost {
  slug: string;
  title: string;
  hook: string;
  publishedAt: Date;
  readingTime: number;
  coverKey?: string;
}

export interface Author {
  id: string;
  forename: string;
  surname: string;
  username: string;
}

interface PreviewData extends ListedPost {
  author: Author;
}

const card = (db: PrismaClient) =>
  db.orm.public.Post.fragment((post) => (
    post
      .where((post) => post.author.some((author) => author.deletedAt.isNull()))
      .select('id', 'slug', 'title', 'hook', 'readingTime', 'publishedAt')
      .include('author', (author) => author.select('id', 'forename', 'surname', 'username'))
      .include('cover', (cover) => cover.include('image', (image) => image.select('key')))
  ));

/** Get cards for the most recently published posts. */
export async function latest(db: PrismaClient, limit: number): Promise<PreviewData[]> {
  const rows = await db.orm.public.Post
    .with(card(db))
    .orderBy([(post) => post.publishedAt.desc(), (post) => post.id.desc()])
    .limit(limit)
    .all();

  return rows.map(({ author, cover, ...rest }) => ({
    ...rest,
    author: author!,
    ...(cover?.image?.key && { coverKey: cover?.image?.key }),
  })).filter((data) => data !== null);
}

/** Get a card for a particular post. Useful for showing search results. */
export async function getCard(db: PrismaClient, id: string): Promise<PreviewData> {
  const post = await db.orm.public.Post
    .with(card(db))
    .where({ id })
    .first();

  if (!post) throw new NotFound();
  const { author, cover, ...rest } = post;

  return {
    ...rest,
    author: author!,
    ...(cover?.image?.key && { coverKey: cover?.image?.key }),
  };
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
    .include('author', (author) => author.select('id', 'forename', 'surname', 'username'))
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

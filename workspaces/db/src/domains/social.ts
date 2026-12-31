import { withConflicts, UniqueConflictError, NotFound } from '../errors.js';
import type { PrismaClient } from '../types.js';
import type { ListedPost } from './post.js';

export interface LikeData {
  userId: string;
  postId: string;
}

/** Like a post. */
export async function likePost(db: PrismaClient, data: LikeData): Promise<void> {
  await db.orm.public.Like.create(data);
}

/** Unlike a post. */
export async function unlikePost(db: PrismaClient, data: LikeData): Promise<void> {
  await db.orm.public.Like.where(data).deleteFirst();
}

export interface FollowData {
  followerId: string;
  followingId: string;
}

/** Follow a person. */
export async function follow(db: PrismaClient, data: FollowData): Promise<void> {
  // try-catch so that trying to follow someone you already follow doesn't cause an error.
  try {
    await withConflicts(() =>  db.orm.public.Follow.create(data));
  } catch (error) {
    if (!(error instanceof UniqueConflictError)) {
      throw error;
    }
  }
}

/** Unfollow a person. */
export async function unfollow(db: PrismaClient, data: FollowData): Promise<void> {
  await db.orm.public.Follow.where(data).deleteFirst();
}

interface Profile {
  id: string;
  forename: string;
  surname: string;
  avatarKey?: string;
  bio: string | null;
  posts: ListedPost[];
}

/** Get a user's public profile. */
export async function getProfile(db: PrismaClient, username: string): Promise<Profile> {
  const profile = await db.orm.public.User
    .where({ username })
    .select('id', 'forename', 'surname', 'bio')
    .include('avatar', (avatar) => avatar.include('image', (image) => image.select('key')))
    .include('posts', (posts) =>
      posts
        .select('id', 'slug', 'title', 'hook', 'readingTime', 'publishedAt')
        .include('cover', (cover) => cover.include('image', (image) => image.select('key'))),
    )
    .first();

  if (!profile) throw new NotFound();

  const { posts, avatar, ...user } = profile;

  return {
    ...user,
    ...(avatar?.image?.key && { avatarKey: avatar?.image?.key }),
    posts: posts.map(({ cover, ...rest }) => ({
      ...rest,
      ...(cover?.image?.key && { coverKey: cover?.image?.key }),
    })),
  };
}

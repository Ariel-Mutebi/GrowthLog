import type { PrismaClient } from '../types.js';
import { getAccess, atLeast } from './draft.js';
import { Unauthorised } from '../errors.js';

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

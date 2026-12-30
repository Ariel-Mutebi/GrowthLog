import type { PrismaClient } from '../types.js';
import type { AccessCheckData } from './draft.js';

interface PublishData {
  draftId: string;
  userId: string;
  slug: string;
  title: string;
  hook: string;
  html: string;
  text: string;
  readingTime: number;
}

interface PostIdentifier {
  id: string;
  slug: string;
}

/**
 * Publish a snapshot of a draft. Idempotent, so can be used for republishing.
 * Access control is the caller's responsibility.
*/
export async function publish(db: PrismaClient, data: PublishData): Promise<PostIdentifier> {
  const { draftId, userId, ...rest } = data;

  const post = await db.orm.public.Post
    .select('id', 'slug')
    .upsert({
      create: {
        ...rest,
        draftId,
        authorId: userId,
        publishedAt: new Date(),
      },
      update: rest,
      conflictOn: ['draftId'],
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

/** Unpublish a post. */
export async function unpublish(db: PrismaClient, data: AccessCheckData): Promise<void> {
  const { userId, draftId } = data;

  await db.orm.public.Post
    .where({
      draftId,
      authorId: userId,
    })
    .deleteFirst();
}

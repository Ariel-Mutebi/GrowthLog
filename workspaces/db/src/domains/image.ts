import type { PrismaClient } from '../types.js';
import { NotFound } from '../errors.js';
import { getAccess, atLeast } from './draft.js';
import { and, or } from '@prisma/orm-postgres/orm-client';

interface AvatarData {
  userId: string;
  key: string;
  mimeType: string;
  sizeBytes: number;
}

/** Set a user's avatar, replacing any current one. */
export async function setAvatar(db: PrismaClient, data: AvatarData): Promise<{ id: string }> {
  const { userId, key, mimeType, sizeBytes } = data;

  const image = await db.orm.public.Image
    .select('id')
    .upsert({
      create: { key, mimeType, sizeBytes },
      update: { mimeType, sizeBytes },
      conflictOn: { key },
    });

  await db.orm.public.Avatar.upsert({
    create: { userId, imageId: image.id },
    update: { imageId: image.id },
    conflictOn: { userId },
  });

  return image;
}

interface GetAvatarData {
  userId: string;
}

export interface BasicImageData {
  id: string;
  key: string;
  mimeType: string;
  status: 'PENDING' | 'UPLOADED' | 'FAILED';
}

const BASIC_SELECT = ['id', 'key', 'mimeType', 'status'] as const;

/** Get basic data about user's avatar. */
export async function getAvatar(db: PrismaClient, data: GetAvatarData): Promise<BasicImageData> {
  const avatar = await db.orm.public.Avatar
    .where(data)
    .include('image', (image) => image.select(...BASIC_SELECT))
    .first();

  if (!avatar?.image) throw new NotFound();

  return avatar.image;
}

interface DraftImageData extends AvatarData {
  draftId: string;
}

/** Add an image to a draft. */
export async function addDraftImage(db: PrismaClient, data: DraftImageData): Promise<{ id: string}> {
  const { userId, draftId, key, mimeType, sizeBytes } = data;

  const access = await getAccess(db, { userId, draftId });
  if (!atLeast('EDITOR', access)) throw new NotFound();

  return await db.orm.public.Image
    .select('id')
    .create({
      key,
      mimeType,
      sizeBytes,
      draftImage: (draftImage) => draftImage.create({ draftId }),
    });
}

interface GetDraftImageData extends GetAvatarData {
  draftId: string;
  imageId: string;
}

/** Get basic data about a draft's image. */
export async function getDraftImage(db: PrismaClient, data: GetDraftImageData): Promise<BasicImageData> {
  const { userId, draftId, imageId } = data;

  const access = await getAccess(db, { userId, draftId });
  if (!atLeast(access, 'READER')) throw new NotFound();

  const draftImage = await db.orm.public.DraftImage
    .where({ draftId, imageId })
    .include('image', (image) => image.select(...BASIC_SELECT))
    .first();

  if (!draftImage?.image) throw new NotFound();

  return draftImage.image;
}

interface CoverImageData extends AvatarData {
  postId: string;
}

/** Set a post's cover image. */
export async function setCover(db: PrismaClient, data: CoverImageData): Promise<{ id: string }> {
  const { userId, postId, key, mimeType, sizeBytes } = data;

  return db.transaction(async (tx) => {
    const image = await tx.orm.public.Image
      .select('id')
      .create({
        key,
        mimeType,
        sizeBytes,
        coverImage: (coverImage) => coverImage.create({ postId }),
      });

    const post = await tx.orm.public.Post
      .where({ id: postId, authorId: userId })
      .updateFirst({ coverImageId: image.id });

    // Throw if not author, roll back image creation.
    if (!post) throw new NotFound();

    return image;
  });
}

/** Get basic data about a post's cover image. */
export async function getCoverImage(db: PrismaClient, data: { postId: string }): Promise<BasicImageData> {
  const { postId } = data;

  const post = await db.orm.public.Post
    .where({ id: postId })
    .include('cover', (cover) =>
      cover.include('image',
        (image) => image.select(...BASIC_SELECT),
      ),
    )
    .first();

  const image = post?.cover?.image;
  if (!image) throw new NotFound();

  return image;
}

interface InspectedImageData {
  id: string;
  width: number;
  height: number;
  sizeBytes: number;
}

/** Mark an image as uploaded. */
export async function markUploaded(db: PrismaClient, data: InspectedImageData): Promise<void> {
  const { id, width, height, sizeBytes } = data;

  await db.orm.public.Image
    .where({ id })
    .updateFirst({
      width,
      height,
      sizeBytes,
      status: 'UPLOADED',
    });
}

/** Mark an image as having failed to be uploaded. */
export async function markFailed(db: PrismaClient, id: string): Promise<void> {
  await db.orm.public.Image
    .where({ id })
    .updateFirst({ status: 'FAILED' });
}

// FOR BACKGROUND JOBS ONLY.

/**
 * Get images which have been orphaned, marked as failed, or
 * or not yet uploaded, and were created before the cut-off.
*/
export async function getStaleImages(db: PrismaClient, cutoff: Date): Promise<BasicImageData[]> {
  return await db.orm.public.Image
    .select(...BASIC_SELECT)
    .where((image) => and(
      image.createdAt.lte(cutoff),
      or(
        image.status.in(['FAILED', 'PENDING']),
        and(
          image.avatar.none(),
          image.draftImage.none(),
          image.coverImage.none(),
          image.postImage.none(),
        ),
      ),
    ))
    .all();
}

/** Delete an image. */
export async function deleteImage(db: PrismaClient, id: string): Promise<void> {
  await db.orm.public.Image.where({ id }).deleteFirst();
}

/** Get draft images. */
export async function getDraftImages(db: PrismaClient, draftId: string): Promise<BasicImageData[]> {
  const draftImages = await db.orm.public.DraftImage
    .where({ draftId })
    .include('image', (image) => image.select(...BASIC_SELECT))
    .all();

  return draftImages.map(draftImage => draftImage.image!);
}

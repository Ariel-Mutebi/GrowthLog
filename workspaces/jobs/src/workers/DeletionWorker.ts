import { GrowthLogWorker } from './GrowthLogWorker.js';
import { DeleteObjectCommand } from '@aws-sdk/client-s3';

import type { Logger } from 'pino';
import type { RedisClientType } from 'redis';
import type { PrismaClient } from '@growthlog/db';
import type { S3Client } from '@aws-sdk/client-s3';
import type { PurgeUnusedImagesJobData } from '../types.js';

import { purgeAccounts } from '@growthlog/db/account';
import {
  getStaleImages,
  deleteImage,
  getDraftImages,
} from '@growthlog/db/image';
import { getHtml } from '@growthlog/db/post';

const DAYS_ACCOUNT_IS_RECOVERABLE = 7;
const IMAGE_GRACE_MS = 60 * 60 * 1000;

export class DeletionWorker extends GrowthLogWorker {
  constructor(
    log: Logger,
    db: PrismaClient,
    redis: RedisClientType,
    private readonly storage: S3Client,
    private readonly bucket: string,
  ) {
    super('deletion', log, db, redis);
    this.registry.set('purge-deleted-users', () => this.purgeDeletedUsers());
    this.registry.set('purge-stale-images', () => this.purgeStaleImages());
    this.registry.set('purge-unused-images', (data) => this.purgeUnusedImages(data as PurgeUnusedImagesJobData));
  }

  private async purgeDeletedUsers() {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - DAYS_ACCOUNT_IS_RECOVERABLE);

    return { purgedUsers: await purgeAccounts(this.db, cutoff) };
  }

  private async purgeStaleImages() {
    const cutoff = new Date(Date.now() - IMAGE_GRACE_MS);
    const images = await getStaleImages(this.db, cutoff);

    let purged = 0;

    for (const image of images) {
      try {
        // Try to delete the object first, so that if it fails, it skips to the catch,
        // and the next run can find the database row and try again.
        await this.storage.send(
          new DeleteObjectCommand({
            Bucket: this.bucket,
            Key: image.key,
          }),
        );

        await deleteImage(this.db, image.id);

        purged++;
      } catch (error) {
        this.log.warn({ imageId: image.id, error }, 'failed to purge image');
      }
    }

    return { purgedImages: purged, failed: images.length - purged };
  }

  /**
   * When a draft is published, it may no longer have all the images that
   * were uploaded to it (some may have been deleted during editing).
   */
  private async purgeUnusedImages({ postId, draftId }: PurgeUnusedImagesJobData) {
    const html = await getHtml(this.db, postId);
    const images = await getDraftImages(this.db, draftId);

    let purged = 0;

    for (const image of images) {
      if (html.includes(image.key)) continue;

      try {
        await this.storage.send(
          new DeleteObjectCommand({
            Bucket: this.bucket,
            Key: image.key,
          }),
        );
        
        await deleteImage(this.db, image.id);

        purged++;
      } catch (error) {
        this.log.warn({ imageId: image.id, error }, 'failed to purge unused image');
      }
    }

    return { purgedImages: purged, failed: images.length - purged };
  }
}

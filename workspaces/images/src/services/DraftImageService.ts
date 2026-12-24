import { randomUUIDv7 } from 'node:crypto';
import { FileTooLargeError } from './errors.js';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { ConfirmService } from './ConfirmService.js';
import type { ImageService } from './interface.js';
import type { S3Client } from '@aws-sdk/client-s3';
import type { PrismaClient } from '@growthlog/db';
import { getDraftImage, addDraftImage } from '@growthlog/db/image';

interface RequestUploadData {
  userId: string;
  draftId: string;
  mimeType: string;
  sizeBytes: number;
}

interface ConfirmUploadData {
  userId: string;
  draftId: string;
  imageId: string;
}

export class DraftImageService implements ImageService<RequestUploadData, ConfirmUploadData> {
  private readonly confirmer: ConfirmService<ConfirmUploadData>;

  constructor(
    private readonly db: PrismaClient,
    private readonly storage: S3Client,
    private readonly bucket: string,
    private readonly maxSizeBytes: number,
    private readonly presignedUrlExpirySeconds: number,
  ) {
    this.confirmer = new ConfirmService(
      this.db,
      this.storage,
      this.bucket,
      this.maxSizeBytes,
      (data: ConfirmUploadData) => getDraftImage(this.db, data),
    );
  }

  public async requestUpload(data: RequestUploadData) {
    const { userId, draftId, mimeType, sizeBytes } = data;

    if (sizeBytes > this.maxSizeBytes) {
      throw new FileTooLargeError(this.maxSizeBytes);
    }

    const key = `${draftId}/${randomUUIDv7()}`;

    const { id: imageId } = await addDraftImage(this.db, {
      userId,
      draftId,
      key,
      mimeType,
      sizeBytes,
    });

    const uploadUrl = await getSignedUrl(
      this.storage,
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        ContentType: mimeType,
      }),
      { expiresIn: this.presignedUrlExpirySeconds },
    );

    return { imageId, uploadUrl };
  }

  public async confirmUpload(data: ConfirmUploadData) {
    await this.confirmer.confirmUpload(data);
  }
}

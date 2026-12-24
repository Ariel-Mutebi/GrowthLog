import { randomUUIDv7 } from 'node:crypto';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { FileTooLargeError } from './errors.js';
import { ConfirmService } from './ConfirmService.js';
import type { ImageService } from './interface.js';
import type { S3Client } from '@aws-sdk/client-s3';
import type { PrismaClient } from '@growthlog/db';
import { getAvatar, setAvatar } from '@growthlog/db/image';

interface RequestUploadData {
  userId: string;
  mimeType: string;
  sizeBytes: number;
}

interface ConfirmUploadData {
  userId: string;
  imageId: string;
}

export class AvatarService implements ImageService<RequestUploadData, ConfirmUploadData> {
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
      (data: ConfirmUploadData) => getAvatar(this.db, data),
    );
  }

  public async requestUpload(data: RequestUploadData) {
    const { userId, mimeType, sizeBytes } = data;

    if (sizeBytes > this.maxSizeBytes) {
      throw new FileTooLargeError(this.maxSizeBytes);
    }

    const key = `${userId}/${randomUUIDv7()}`;

    const { id: imageId } = await setAvatar(this.db, {
      userId,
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

import {
  GetObjectCommand,
  HeadObjectCommand,
  NotFound,
} from '@aws-sdk/client-s3';
import imageSize from 'image-size';
import { fileTypeFromBuffer } from 'file-type';
import {
  FileTooLargeError,
  FileTypeMismatchError,
  ObjectNotUploadedError,
  UploadAlreadyFailedError,
} from './errors.js';

import type { S3Client } from '@aws-sdk/client-s3';
import type { PrismaClient } from '@growthlog/db';
import { markUploaded, markFailed, type BasicImageData } from '@growthlog/db/image';

export class ConfirmService<T> {
  constructor (
    private readonly db: PrismaClient,
    private readonly storage: S3Client,
    private readonly bucket: string,
    private readonly maxSizeBytes: number,
    private readonly getImage: (data: T) => Promise<BasicImageData>,
  ) {}

  public async confirmUpload(data: T): Promise<void> {
    const image = await this.getImage(data);

    if (image.status === 'UPLOADED') return;
    if (image.status === 'FAILED') throw new UploadAlreadyFailedError();

    try {
      const sizeBytes = await this.verifyObjectUploaded(image.key);
      const { height, width } = await this.verifyFileContent(image.key, image.mimeType);

      await markUploaded(this.db, {
        id: image.id,
        width,
        height,
        sizeBytes,
      });
    } catch (error) {
      if (
        error instanceof FileTooLargeError ||
        error instanceof FileTypeMismatchError
      ) {
        await markFailed(this.db, image.id);
      }

      throw error;
    }
  };

  private async verifyObjectUploaded(key: string): Promise<number> {
    try {
      const { ContentLength } = await this.storage.send(
        new HeadObjectCommand({
          Bucket: this.bucket,
          Key: key,
        }),
      );

      if (!ContentLength) {
        throw new ObjectNotUploadedError();
      }

      if (ContentLength > this.maxSizeBytes) {
        throw new FileTooLargeError(this.maxSizeBytes);
      }

      return ContentLength;
    } catch (error) {
      if (error instanceof NotFound) {
        throw new ObjectNotUploadedError();
      }

      throw error;
    }
  }

  private async verifyFileContent(key: string, declaredMimeType: string) {
    const { Body } = await this.storage.send(
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Range: 'bytes=0-262143',
      }),
    );

    const bytes = await Body!.transformToByteArray();
    const mimeType = await fileTypeFromBuffer(bytes);

    if (mimeType?.mime !== declaredMimeType) {
      throw new FileTypeMismatchError();
    }

    return imageSize(bytes);
  }
}

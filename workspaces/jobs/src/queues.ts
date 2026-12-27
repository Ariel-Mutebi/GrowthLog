import { Queue, createNodeRedisClient } from 'bullmq';
import { opts } from './options.js';
import type { RedisClientType } from 'redis';
import type {
  Cleaner,
  Emailer,
  PurgeUnusedImagesJobData,
  EmailJobData,
} from './types.js';

class Adapter extends Queue {
  constructor(name: string, raw: RedisClientType) {
    super(name, { connection: createNodeRedisClient(raw) });
  }
}

export class DeletionQueue extends Adapter implements Cleaner {
  constructor(redis: RedisClientType) {
    super('deletion', redis);
  }

  async purgeUnusedImages(data: PurgeUnusedImagesJobData): Promise<void> {
    await this.add('purge-unused-images', data, opts);
  }
}

export class EmailQueue extends Adapter implements Emailer {
  constructor(redis: RedisClientType) {
    super('email', redis);
  }

  async sendVerificationEmail(data: EmailJobData): Promise<void> {
    await this.add('send-verification-email', data, opts);
  }

  async sendChangeEmail(data: EmailJobData): Promise<void> {
    await this.add('send-change-email', data, opts);
  }

  async sendResetPassword(data: EmailJobData): Promise<void> {
    await this.add('send-reset-password', data, opts);
  }
}

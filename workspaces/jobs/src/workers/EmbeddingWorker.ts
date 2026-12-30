import { GrowthLogWorker } from './GrowthLogWorker.js';
import { loadModel } from '@growthlog/model';

import type { Logger } from 'pino';
import type { RedisClientType } from 'redis';
import type { PrismaClient } from '@growthlog/db';
import type { EmbeddingJobData } from '../types.js';

export class EmbeddingWorker extends GrowthLogWorker {
  constructor (
    log: Logger,
    db: PrismaClient,
    redis: RedisClientType,
  ) {
    super('embedding', log, db, redis);

    this.registry.set('embed-post', (data) => this.embed(data as EmbeddingJobData));
  }

  public async loadModel() {
    try {
      await loadModel();
      this.log.info('Embedding model loaded');
    } catch (error) {
      this.log.error(error, 'Failed to load embedding model');
    }
  }

  private async embed(data: EmbeddingJobData) {}
}

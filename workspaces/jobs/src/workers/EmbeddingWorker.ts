import { GrowthLogWorker } from './GrowthLogWorker.js';
import {
  averageEmbeddings,
  embed,
  loadModel,
  MODEL_VERSION,
} from '@growthlog/model';
import { saveEmbedding } from '@growthlog/db/post';

import type { Logger } from 'pino';
import type { RedisClientType } from 'redis';
import type { PrismaClient } from '@growthlog/db';
import type { EmbeddingJobData } from '../types.js';

const MAX_CHARS = 1200;
const sentences = new Intl.Segmenter('en', { granularity: 'sentence' });

interface Chunk {
  position: number;
  text: string;
  startOffset: number;
  endOffset: number;
}

/** Yields the range of each sentence, cutting any that are longer than the limit. */
function* sentenceSpans(text: string, maxChars: number) {
  for (const { segment, index } of sentences.segment(text)) {
    let start = index;
    const end = index + segment.length;

    while (end - start > maxChars) {
      const space = text.lastIndexOf(' ', start + maxChars - 1);
      const cut = space > start ? space + 1 : start + maxChars;
      yield { start, end: cut };
      start = cut;
    }

    yield { start, end };
  }
}

/** Splits text into chunks of whole sentences where possible, recording where each one sits. */
export function chunkText(text: string, maxChars = MAX_CHARS): Chunk[] {
  const chunks: Chunk[] = [];
  let start = 0;
  let end = 0;

  const flush = () => {
    const raw = text.slice(start, end);
    const content = raw.trim();
    if (!content) return;

    const startOffset = start + raw.length - raw.trimStart().length;

    chunks.push({
      position: chunks.length,
      text: content,
      startOffset,
      endOffset: startOffset + content.length,
    });
  };

  for (const span of sentenceSpans(text, maxChars)) {
    if (span.end - start > maxChars) {
      flush();
      start = span.start;
    }
    end = span.end;
  }

  flush();
  return chunks;
}

export class EmbeddingWorker extends GrowthLogWorker {
  constructor (
    log: Logger,
    db: PrismaClient,
    redis: RedisClientType,
  ) {
    super('embedding', log, db, redis);

    this.registry.set('embed-post', (data) => this.embedPost(data as EmbeddingJobData));
  }

  public async loadModel() {
    try {
      await loadModel();
      this.log.info('Embedding model loaded');
    } catch (error) {
      this.log.error(error, 'Failed to load embedding model');
    }
  }

  private async embedPost(data: EmbeddingJobData) {
    const { postId, title, hook, text } = data;
    const chunks = chunkText(text);

    const [headingVector, ...chunkVectors] = await embed([
      `${title}\n${hook}`,
      ...chunks.map((chunk) => chunk.text),
    ]);

    await saveEmbedding(this.db, {
      postId,
      modelVersion: MODEL_VERSION,
      embedding: averageEmbeddings([headingVector!, ...chunkVectors]),
      chunks: chunks.map((chunk, i) => ({
        ...chunk,
        embedding: chunkVectors[i]!,
        modelVersion: MODEL_VERSION,
      })),
    });

    return { postId, chunks: chunks.length };
  }
}

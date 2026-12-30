import { runtime } from './runtime.js';
import { opts } from './options.js';
import { DeletionQueue } from './queues.js';
import { DeletionWorker } from './workers/DeletionWorker.js';
import { EmailWorker } from './workers/EmailWorker.js';
import { EmbeddingWorker } from './workers/EmbeddingWorker.js';

const deletionQueue = new DeletionQueue(runtime.redis);

await deletionQueue.upsertJobScheduler(
  'user-purge-scheduler',
  { pattern: '0 * * * *' },
  {
    name: 'purge-deleted-users',
    opts,
  },
);

await deletionQueue.upsertJobScheduler(
  'image-purge-scheduler',
  { pattern: '*/15 * * * *' },
  {
    name: 'purge-stale-images',
    opts,
  },
);

const deletionWorker = new DeletionWorker(
  runtime.log,
  runtime.db,
  runtime.redis,
  runtime.storage,
  runtime.config.PUBLIC_IMAGE_BUCKET,
);

const emailWorker = new EmailWorker(
  runtime.log,
  runtime.db,
  runtime.redis,
  {
    host: runtime.config.SMTP_HOST,
    port: runtime.config.SMTP_PORT,
    user: runtime.config.SMTP_USER,
    pass: runtime.config.SMTP_PASS,
    from: runtime.config.FROM_EMAIL,
    secure: runtime.config.NODE_ENV === 'production',
  },
  runtime.config.WEB_ENDPOINT,
);

await emailWorker.check();

const embeddingWorker = new EmbeddingWorker(
  runtime.log,
  runtime.db,
  runtime.redis,
);

await embeddingWorker.loadModel();

async function shutdown() {
  await deletionWorker.close();
  await deletionQueue.close();
  await emailWorker.close();
  await runtime.stop();
  process.exit(0);
}

process.once('SIGTERM', () => void shutdown());
process.once('SIGINT', () => void shutdown());

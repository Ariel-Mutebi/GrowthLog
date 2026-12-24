import { HeadBucketCommand } from '@aws-sdk/client-s3';
import type { FastifyPluginAsync } from 'fastify';

const report = (isHealthy: boolean) => isHealthy ? 'ok' : 'unavailable';

// Not under routes because an autohook requires JWT authentication there.
// Yet this is called by Docker, which obviously can't authenticate itself.
export const health: FastifyPluginAsync = async (app) => {
  app.get('/health', async (_req, res) => {
    const [databaseCheck, bucketCheck] = await Promise.allSettled([
      app.prisma.query(
        app.prisma.raw.sql`SELECT 1 AS value`
          .returnsRow({ value: 'pg/int4@1' })
          .build(),
      ),
      app.storage.send(
        new HeadBucketCommand({ Bucket: app.config.PUBLIC_IMAGE_BUCKET }),
        { abortSignal: AbortSignal.timeout(2000) },
      ),
    ]);

    const databaseHealthy = databaseCheck.status === 'fulfilled';
    const bucketHealthy = bucketCheck.status === 'fulfilled';
    const ready = databaseHealthy && bucketHealthy;

    const results = {
      database: report(databaseHealthy),
      bucket: report(bucketHealthy),
    };

    if (!ready) {
      app.log.warn(results, 'Image API health check failed');
    }

    return res.code(ready ? 200 : 503).send({
      status: report(ready),
      checks: results,
    });
  });
};

import { HeadBucketCommand } from '@aws-sdk/client-s3';
import type { FastifyPluginAsync } from 'fastify';

const report = (isHealthy: boolean) => isHealthy ? 'ok' : 'unavailable';

export const healthPlugin: FastifyPluginAsync = async (app) => {
  app.get('/health/live', async (_req, res) => {
    return res.code(200).send({ status: 'ok' });
  });

  app.get('/health/ready', async (_req, res) => {
    const [databaseCheck, bucketCheck] = await Promise.allSettled([
      await app.prisma.query(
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
      app.log.warn(results, 'Image API readiness check failed');
    }

    return res.code(ready ? 200 : 503).send({
      status: report(ready),
      checks: results,
    });
  });
};

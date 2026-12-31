import type { FastifyPluginAsync } from 'fastify';

const report = (isHealthy: boolean) => isHealthy ? 'ok' : 'unavailable';

const router: FastifyPluginAsync = async (app) => {
  app.get('/', async (_req, res) => {
    const checks = await Promise.allSettled([
      app.prisma.query(
        app.prisma.raw.sql`SELECT 1 AS value`
          .returnsRow({ value: 'pg/int4@1' })
          .build(),
      ),
      app.redis.ping(),
    ]);

    const databaseHealthy = checks[0].status === 'fulfilled';
    const redisHealthy = checks[1].status === 'fulfilled';
    const ready = databaseHealthy && redisHealthy;

    const results = {
      database: report(databaseHealthy),
      redis: report(redisHealthy),
    };

    if (!ready) {
      app.log.warn(results, 'API readiness check failed');
    }

    return res.code(ready ? 200 : 503).send({
      status: report(ready),
      checks: results,
    });
  });
};

export default router;

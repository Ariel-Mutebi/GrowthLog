import fp from 'fastify-plugin';
import { NotFound } from '@growthlog/db';

export default fp(async (app) => {
  app.setErrorHandler((error, _req, res) => {
    if (error instanceof NotFound) {
      return res.status(404).send({
        error: 'NotFound',
        message: 'This post or comment could not be found.',
      });
    }

    throw error;
  });
});

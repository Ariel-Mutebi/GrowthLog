import { NotFound, Unauthorised } from '@growthlog/db';
import type { Static } from '@sinclair/typebox';
import type {
  NotFound as NotFoundResponse,
  Forbidden,
} from '@/schema/shared/responses.js';
import fp from 'fastify-plugin';

export default fp(async (app) => {
  app.setErrorHandler((error, _req, res) => {
    if (error instanceof Unauthorised) {
      return res.code(403).send({
        error: 'Forbidden',
        message: 'You do not have enough permissions to complete this action',
      } satisfies Static<typeof Forbidden>);
    }

    if (error instanceof NotFound) {
      return res.code(404).send({
        error: 'NotFound',
        message: 'This draft, thread, comment, or collaborator could not be found',
      } satisfies Static<typeof NotFoundResponse>);
    }
  });
});

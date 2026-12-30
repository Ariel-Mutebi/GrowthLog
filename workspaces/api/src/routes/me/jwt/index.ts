import jwt from 'jsonwebtoken';
import { Handoff } from '@/schema/handoff.js';
import { assertIsLoggedIn } from '@/auth/preHandler.js';
import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';

const router: FastifyPluginAsyncTypebox = async (app) => {
  app.get('/', {
    schema: Handoff,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    const token = jwt.sign(
      {},
      app.config.JWT_SECRET,
      {
        algorithm: 'HS256',
        subject: req.user.id,
        expiresIn: '60s',
      },
    );

    return res.send({ token });
  });
};

export default router;

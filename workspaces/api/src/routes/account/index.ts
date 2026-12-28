import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import { AccountService } from '@/services/users/AccountService.js';
import { UniqueConflictError, InvalidCode } from '@growthlog/db';
import { WeakPasswordError } from '@/services/users/shared/errors.js';
import { isLoggedIn, assertIsLoggedIn } from '@/auth/preHandler.js';
import {
  GetAvatar,
  Register,
  RequestEmailVerification,
  VerifyEmail,
} from '@/schema/account.js';

/** Rate-limit account creation to one per ip per day to prevent spam. */
const REGISTRATION_WINDOW_MS = 24 * 3600 * 1000;

const router: FastifyPluginAsyncTypebox = async (app) => {
  const account = new AccountService(
    app.prisma,
    app.emailer,
    app.redis,
    app.config.REDIS_KEY_PREFIX,
  );

  app.post('/', {
    schema: Register,
    config: {
      rateLimit: {
        max: 1,
        timeWindow: REGISTRATION_WINDOW_MS,
        keyGenerator: (req) => `registration:${req.ip}`,
      },
    },
  }, async (req, res) => {
    try {
      const user = await account.create(req.body);
      await req.logIn(user);
      return res.code(201).send(user);
    } catch (error) {
      if (error instanceof WeakPasswordError) {
        return res.code(400).send({
          error: 'BadRequest',
          message: 'This password is too weak',
          suggestions: error.suggestions as string[],
        });
      }

      if (error instanceof UniqueConflictError) {
        return res.code(409).send({
          error: 'Conflict',
          message: `This ${error.field} is already in use`,
        });
      }

      throw error;
    }
  });

  app.post('/email/request-verification', {
    schema: RequestEmailVerification,
    preHandler: isLoggedIn,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    await account.requestEmailVerification(req.user.id);

    return res.code(204).send(null);
  });

  app.post('/email/verify', {
    schema: VerifyEmail,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    try {
      await account.verifyEmail(req.body.code);
      return res.code(204).send(null);
    } catch (error) {
      if (error instanceof InvalidCode) {
        return res.code(400).send({
          error: 'BadRequest',
          message: 'This email verification code is invalid',
        });
      }

      throw error;
    }
  });

  app.get('/avatar', {
    schema: GetAvatar,
    preHandler: isLoggedIn,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    const avatar = await account.getAvatar(req.user.id);
    return res.code(200).send(avatar);
  });
};

export default router;

import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import { AccountService } from '@/services/users/AccountService.js';
import { UniqueConflictError, InvalidCode } from '@growthlog/db';
import { ForbiddenError, WeakPasswordError } from '@/services/errors.js';
import { isLoggedIn, assertIsLoggedIn } from '@/auth/preHandler.js';
import {
  ChangePassword,
  DeleteAccount,
  GetAvatar,
  GetSettings,
  Register,
  RequestEmailChange,
  RequestEmailVerification,
  RequestPasswordReset,
  ResetPassword,
  UpdateProfile,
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
    const user = await account.create(req.body);
    await req.logIn(user);
    return res.code(201).send(user);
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
    await account.verifyEmail(req.body.code);
    return res.code(204).send(null);
  });

  app.get('/avatar', {
    schema: GetAvatar,
    preHandler: isLoggedIn,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    const avatar = await account.getAvatar(req.user.id);
    return res.code(200).send(avatar);
  });

  app.get('/settings', {
    schema: GetSettings,
    preHandler: isLoggedIn,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    const settings = await account.getSettings(req.user.id);
    return res.code(200).send(settings);
  });

  app.patch('/settings/profile', {
    schema: UpdateProfile,
    preHandler: isLoggedIn,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    await account.updateProfile({
      ...req.body,
      id: req.user.id,
    });

    return res.code(204).send(null);
  });

  app.post('/email/request-change', {
    schema: RequestEmailChange,
    preHandler: isLoggedIn,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    await account.requestEmailChange({
      userId: req.user.id,
      newEmail: req.body.newEmail,
      currentPassword: req.body.currentPassword,
    });

    return res.code(204).send(null);
  });

  app.post('/password/change', {
    schema: ChangePassword,
    preHandler: isLoggedIn,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    await account.changePassword({
      userId: req.user.id,
      newPassword: req.body.newPassword,
      currentPassword: req.body.currentPassword,
    });

    return res.code(204).send(null);
  });

  app.post('password/request-reset', {
    schema: RequestPasswordReset,
    preHandler: isLoggedIn,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    await account.requestPasswordReset({
      userId: req.user.id,
      currentPassword: req.body.currentPassword,
    });

    return res.code(204).send(null);
  });

  app.post('password/reset', {
    schema: ResetPassword,
  }, async (req, res) => {
    await account.resetPassword(req.body);
    return res.code(204).send(null);
  });

  app.delete('/', {
    schema: DeleteAccount,
    preHandler: isLoggedIn,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    await account.delete(req.user.id);
    return res.code(204).send(null);
  });

  app.setErrorHandler((error, _req, res) => {
    if (error instanceof WeakPasswordError) {
      return res.code(400).send({
        error: 'BadRequest',
        message: 'This password is too weak',
        suggestions: error.suggestions as string[],
      });
    }

    if (error instanceof InvalidCode) {
      return res.code(400).send({
        error: 'BadRequest',
        message: 'This code is invalid',
      });
    }
  
    if (error instanceof ForbiddenError) {
      return res.code(403).send({
        error: 'Forbidden',
        message: 'Please provide your current password to complete this action.',
      });
    }

    if (error instanceof UniqueConflictError) {
      return res.code(409).send({
        error: 'Conflict',
        message: `This ${error.field} is already in use`,
      });
    }

    throw error;
  });
};

export default router;

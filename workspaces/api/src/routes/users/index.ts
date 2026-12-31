import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import { UserService } from '@/services/users/UserService.js';
import { Follow, Unfollow, GetProfile } from '@/schema/user.js';
import { isLoggedIn, assertIsLoggedIn } from '@/auth/preHandler.js';

const router: FastifyPluginAsyncTypebox = async (app) => {
  const service = new UserService(app.prisma);

  app.put('/:userId/followers', {
    schema: Follow,
    preHandler: isLoggedIn,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    await service.follow({
      followerId: req.user.id,
      followingId: req.params.userId,
    });

    return res.code(204).send(null);
  });

  app.delete('/:userId/followers', {
    schema: Unfollow,
    preHandler: isLoggedIn,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    await service.unfollow({
      followerId: req.user.id,
      followingId: req.params.userId,
    });

    return res.code(204).send(null);
  });

  app.get('/:username', {
    schema: GetProfile,
  }, async (req, res) => {
    const profile = await service.getProfile(req.params.username);
    return res.code(200).send(profile);
  });
};

export default router;

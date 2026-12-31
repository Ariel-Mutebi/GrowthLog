import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import { LikeService } from '@/services/posts/LikeService.js';
import { LikePost, UnlikePost } from '@/schema/like.js';
import { assertIsLoggedIn, isLoggedIn } from '@/auth/preHandler.js';

const router: FastifyPluginAsyncTypebox = async (app) => {
  app.addHook('preHandler', isLoggedIn);
  const service = new LikeService(app.prisma);

  app.put('/', {
    schema: LikePost,
  }, async (req, res) => {
    assertIsLoggedIn(req);
    
    await service.like({
      userId: req.user.id,
      postId: req.params.postId,
    });

    return res.code(204).send(null);
  });

  app.delete('/', {
    schema: UnlikePost,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    await service.unlike({
      userId: req.user.id,
      postId: req.params.postId,
    });

    return res.code(204).send(null);
  });
};

export default router;

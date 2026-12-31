import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import { PublishService } from '@/services/drafts/PublishService.js';
import { Prepublish, Publish, Unpublish } from '@/schema/publishing.js';
import { assertIsLoggedIn } from '@/auth/preHandler.js';

const router: FastifyPluginAsyncTypebox = async (app) => {
  const service = new PublishService(
    app.prisma,
    app.config.PUBLIC_STORAGE_ENDPOINT,
    app.cleaner,
    app.embedder,
  );

  app.get('/', {
    schema: Prepublish,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    const prepublish = await service.prepublish({
      userId: req.user.id,
      draftId: req.params.draftId,
    });

    return res.code(200).send(prepublish);
  });

  app.post('/', {
    schema: Publish,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    const post = await service.publish({
      userId: req.user.id,
      draftId: req.params.draftId,
      slug: req.body.slug,
      title: req.body.title,
      hook: req.body.hook,
    });

    return res.code(201).send(post);
  });

  app.delete('/', {
    schema: Unpublish,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    await service.unpublish({
      userId: req.user.id,
      draftId: req.params.draftId,
    });

    return res.code(204).send(null);
  });
};

export default router;

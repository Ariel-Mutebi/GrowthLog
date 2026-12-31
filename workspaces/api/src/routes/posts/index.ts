import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import { PostService } from '@/services/posts/PostService.js';
import { GetFeed, ReadPost } from '@/schema/post.js';

const router: FastifyPluginAsyncTypebox = async (app) => {
  const service = new PostService(app.prisma);

  app.get('/', {
    schema: GetFeed,
  }, async (_req, res) => {
    const feed = await service.getFeed();
    return res.status(200).send(feed);
  });

  app.get('/:slug', {
    schema: ReadPost,
  }, async (req, res) => {
    const data = await service.readPost(req.params.slug);
    return res.status(200).send(data);
  });
};

export default router;

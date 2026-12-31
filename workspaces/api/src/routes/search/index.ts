import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import { SearchService } from '@/services/search/SearchService.js';
import { AuthorSearch, SimilarPosts, PostSearch } from '@/schema/search.js';

const router: FastifyPluginAsyncTypebox = async (app) => {
  const service = new SearchService(app.prisma);

  app.get('/authors', {
    schema: AuthorSearch,
  }, async (req, res) => {
    const authors = await service.authorSearch(req.query.term);
    return res.code(200).send(authors);
  });

  app.get('/posts', {
    schema: PostSearch,
  }, async (req, res) => {
    const posts = await service.postSearch(req.query.term);
    return res.code(200).send(posts);
  });

  app.get('/:postId/similar', {
    schema: SimilarPosts,
  }, async (req, res) => {
    const posts = await service.similarPosts(req.params.postId);
    return res.code(200).send(posts);
  });
};

export default router;

import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import { CommentService } from '@/services/posts/CommentService.js';
import { isLoggedIn, assertIsLoggedIn } from '@/auth/preHandler.js';
import {
  Comment,
  DeleteComment,
  EditComment,
  GetComments,
  GetReplies,
  LikeComment,
  Reply,
  UnlikeComment,
} from '@/schema/comment.js';

const router: FastifyPluginAsyncTypebox = async (app) => {
  const service = new CommentService(app.prisma);

  app.post('/', {
    schema: Comment,
    preHandler: isLoggedIn,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    const comment = await service.comment({
      commenterId: req.user.id,
      postId: req.params.postId,
      text: req.body.text,
    });

    return res.code(201).send(comment);
  });

  app.post('/:commentId/replies', {
    schema: Reply,
    preHandler: isLoggedIn,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    const reply = await service.reply({
      commenterId: req.user.id,
      postId: req.params.postId,
      parentId: req.params.commentId,
      text: req.body.text,
    });

    return res.code(201).send(reply);
  });

  app.get('/', {
    schema: GetComments,
  }, async (req, res) => {
    const comments = await service.getComments(req.params.postId);
    return res.code(200).send(comments);
  });

  app.get('/:commentId/replies', {
    schema: GetReplies,
  }, async (req, res) => {
    const replies = await service.getReplies(req.params.commentId);
    return res.code(200).send(replies);
  });

  app.put('/:commentId/likes', {
    schema: LikeComment,
    preHandler: isLoggedIn,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    await service.like({
      userId: req.user.id,
      commentId: req.params.commentId,
    });

    return res.code(204).send(null);
  });

  app.delete('/:commentId/likes', {
    schema: UnlikeComment,
    preHandler: isLoggedIn,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    await service.unlike({
      userId: req.user.id,
      commentId: req.params.commentId,
    });

    return res.code(204).send(null);
  });

  app.patch('/:commentId', {
    schema: EditComment,
    preHandler: isLoggedIn,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    await service.edit({
      text: req.body.text,
      userId: req.user.id,
      postId: req.params.postId,
      commentId: req.params.commentId,
    });

    return res.code(204).send(null);
  });

  app.delete('/:commentId', {
    schema: DeleteComment,
    preHandler: isLoggedIn,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    await service.delete({
      commenterId: req.user.id,
      postId: req.params.postId,
      commentId: req.params.commentId,
    });

    return res.code(204).send(null);
  });
};

export default router;

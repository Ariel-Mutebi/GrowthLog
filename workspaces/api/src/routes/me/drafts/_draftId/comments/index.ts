import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import { assertIsLoggedIn } from '@/auth/preHandler.js';
import { ThreadService } from '@/services/drafts/ThreadService.js';
import {
  CreateThread,
  EditComment,
  GetThreads,
  GetThread,
  Reply,
  DeleteComment,
  MarkResolved,
} from '@/schema/thread.js';

const router: FastifyPluginAsyncTypebox = async (app) => {
  const service = new ThreadService(app.prisma);

  app.post('/', {
    schema: CreateThread,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    const thread = await service.createThread({
      userId: req.user.id,
      draftId: req.params.draftId,
      anchorStart: req.body.anchorStart,
      anchorEnd: req.body.anchorEnd,
      quotedText: req.body.quotedText,
      text: req.body.text,
    });

    return res.code(201).send(thread);
  });

  app.get('/', {
    schema: GetThreads,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    const threads = await service.getThreads({
      userId: req.user.id,
      draftId: req.params.draftId,
    });

    return res.code(200).send(threads);
  });

  app.get('/:threadId', {
    schema: GetThread,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    const thread = await service.getThread({
      userId: req.user.id,
      draftId: req.params.draftId,
      threadId: req.params.threadId,
    });

    return res.code(200).send(thread);
  });

  app.post('/:threadId', {
    schema: Reply,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    await service.reply({
      userId: req.user.id,
      draftId: req.params.draftId,
      threadId: req.params.threadId,
      text: req.body.text,
    });

    return res.code(204).send(null);
  });

  app.patch('/:threadId/:commentId', {
    schema: EditComment,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    await service.editComment({
      userId: req.user.id,
      draftId: req.params.draftId,
      threadId: req.params.threadId,
      commentId: req.params.commentId,
      text: req.body.text,
    });

    return res.code(204).send(null);
  });

  app.delete('/:threadId/:commentId', {
    schema: DeleteComment,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    await service.deleteComment({
      userId: req.user.id,
      draftId: req.params.draftId,
      threadId: req.params.threadId,
      commentId: req.params.commentId,
    });

    return res.code(204).send(null);
  });

  app.post('/:threadId/resolve', {
    schema: MarkResolved,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    await service.resolveThread({
      userId: req.user.id,
      draftId: req.params.draftId,
      threadId: req.params.threadId,
    });

    return res.code(204).send(null);
  });
};

export default router;

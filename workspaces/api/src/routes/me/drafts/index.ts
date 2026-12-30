import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import { assertIsLoggedIn } from '@/auth/preHandler.js';
import { DraftService } from '@/services/drafts/DraftService.js';
import {
  CreateDraft,
  DeleteDraft,
  GetDeleted,
  GetDraft,
  GetDrafts,
  Rename,
  Restore,
} from '@/schema/draft.js';

const router: FastifyPluginAsyncTypebox = async (app) => {
  const service = new DraftService(app.prisma);

  app.post('/', {
    schema: CreateDraft,
  }, async (req, res) => {
    assertIsLoggedIn(req);
    
    const draft = await service.create(req.user.id);
    return res.code(201).send(draft);
  });

  app.get('/', {
    schema: GetDrafts,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    const drafts = await service.getDrafts({
      userId: req.user.id,
      ...(req.query.state && { state: req.query.state }),
    });

    return res.code(200).send(drafts);
  });

  app.get('/:draftId', {
    schema: GetDraft,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    const draft = await service.getDraft({
      userId: req.user.id,
      draftId: req.params.draftId,
    });

    return res.code(200).send(draft);
  });

  app.patch('/:draftId', {
    schema: Rename,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    const draft = await service.rename({
      userId: req.user.id,
      draftId: req.params.draftId,
      title: req.body.title,
    });

    return res.code(200).send(draft);
  });

  app.delete('/:draftId', {
    schema: DeleteDraft,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    await service.delete({
      userId: req.user.id,
      draftId: req.params.draftId,
    });

    return res.code(204).send(null);
  });

  app.get('/deleted', {
    schema: GetDeleted,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    const deleted = await service.getDeleted(req.user.id);
    return res.code(200).send(deleted);
  });

  app.post('/deleted/:draftId/restore', {
    schema: Restore,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    await service.restore({
      userId: req.user.id,
      draftId: req.params.draftId,
    });

    return res.code(204).send(null);
  });
};

export default router;

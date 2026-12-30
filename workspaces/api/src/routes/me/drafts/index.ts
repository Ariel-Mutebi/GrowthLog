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
import { NotFound, Unauthorised } from '@growthlog/db';
import type { Static } from '@sinclair/typebox';
import type { Forbidden, NotFound as NotFoundResponse } from '@/schema/shared/responses.js';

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

  app.setErrorHandler((error, _req, res) => {
    if (error instanceof Unauthorised) {
      return res.code(403).send({
        error: 'Forbidden',
        message: 'You do not have enough permissions to complete this action',
      } satisfies Static<typeof Forbidden>);
    }

    if (error instanceof NotFound) {
      return res.code(404).send({
        error: 'NotFound',
        message: 'This draft could not be found',
      } satisfies Static<typeof NotFoundResponse>);
    }
  });
};

export default router;

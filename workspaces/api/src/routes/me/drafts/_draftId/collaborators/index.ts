import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';
import { assertIsLoggedIn } from '@/auth/preHandler.js';
import { CollabService } from '@/services/drafts/CollabService.js';
import {
  AddCollaborator,
  ChangeRole,
  RemoveCollaborator,
} from '@/schema/collaborator.js';

const router: FastifyPluginAsyncTypebox = async (app) => {
  const service = new CollabService(app.prisma);

  app.post('/', {
    schema: AddCollaborator,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    await service.addCollaborator({
      userId: req.user.id,
      draftId: req.params.draftId,
      collaboratorId: req.body.collaboratorId,
      role: req.body.role,
    });

    return res.code(204).send(null);
  });

  app.patch('/:collaboratorId', {
    schema: ChangeRole,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    await service.changeRole({
      userId: req.user.id,
      draftId: req.params.draftId,
      collaboratorId: req.params.collaboratorId,
      role: req.body.role,
    });

    return res.code(204).send(null);
  });

  app.delete('/:collaboratorId', {
    schema: RemoveCollaborator,
  }, async (req, res) => {
    assertIsLoggedIn(req);

    await service.removeCollaborator({
      userId: req.user.id,
      draftId: req.params.draftId,
      collaboratorId: req.params.collaboratorId,
    });

    return res.code(204).send(null);
  });
};

export default router;

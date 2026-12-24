import { Confirm, RequestUpload } from '../../schemas/avatars.js';
import { AvatarService } from '../../services/AvatarService.js';
import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';

const router: FastifyPluginAsyncTypebox = async (app) => {
  const service = new AvatarService(
    app.prisma,
    app.storage,
    app.config.PUBLIC_IMAGE_BUCKET,
    app.config.PUBLIC_MAX_AVATAR_SIZE_BYTES,
    app.config.PRESIGNED_URL_EXPIRY_SECONDS,
  );

  app.post('/request-upload', {
    schema: RequestUpload,
  }, async (req, res) => {
    const permission = await service.requestUpload({
      userId: req.user.sub,
      mimeType: req.body.mimeType,
      sizeBytes: req.body.sizeBytes,
    });

    return res.code(200).send(permission);
  });

  app.post('/:id/confirm', {
    schema: Confirm,
  }, async (req, res) => {
    await service.confirmUpload({
      userId: req.user.sub,
      imageId: req.params.id,
    });

    return res.code(204).send(null);
  });
};

export default router;

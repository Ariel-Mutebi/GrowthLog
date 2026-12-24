import { Confirm, RequestUpload } from '../../schemas/draftImages.js';
import { DraftImageService } from '../../services/DraftImageService.js';
import { NotFound as DraftNotFound } from '@growthlog/db';
import type { Static } from '@sinclair/typebox';
import type { NotFound } from '../../schemas/shared/responses.js';
import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';

const router: FastifyPluginAsyncTypebox = async (app) => {
  const service = new DraftImageService(
    app.prisma,
    app.storage,
    app.config.PUBLIC_IMAGE_BUCKET,
    app.config.PUBLIC_MAX_IMAGE_SIZE_BYTES,
    app.config.PRESIGNED_URL_EXPIRY_SECONDS,
  );

  app.post('/:draftId/request-upload/', {
    schema: RequestUpload,
  }, async (req, res) => {
    const response = await service.requestUpload({
      userId: req.user.sub,
      draftId: req.params.draftId,
      mimeType: req.body.mimeType,
      sizeBytes: req.body.sizeBytes,
    });

    return res.code(200).send(response);
  });

  app.post('/:draftId/:imageId/confirm', {
    schema: Confirm,
  }, async (req, res) => {
    await service.confirmUpload({
      userId: req.user.sub,
      draftId: req.params.draftId,
      imageId: req.params.imageId,
    });

    return res.code(204).send(null);
  });

  app.setErrorHandler((error, _req, res) => {
    if (error instanceof DraftNotFound) {
      return res.code(404).send({
        error: 'NotFound',
        message: 'This draft could not be found',
      } satisfies Static<typeof NotFound>);
    }

    throw error;
  });
};

export default router;

import { Confirm, RequestUpload } from '../../schemas/coverImages.js';
import { CoverImageService } from '../../services/CoverImageService.js';
import { NotFound as PostNotFound } from '@growthlog/db';
import type { Static } from '@sinclair/typebox';
import type { NotFound } from '../../schemas/shared/responses.js';
import type { FastifyPluginAsyncTypebox } from '@fastify/type-provider-typebox';

const router: FastifyPluginAsyncTypebox = async (app) => {
  const service = new CoverImageService(
    app.prisma,
    app.storage,
    app.config.PUBLIC_IMAGE_BUCKET,
    app.config.PUBLIC_MAX_IMAGE_SIZE_BYTES,
    app.config.PRESIGNED_URL_EXPIRY_SECONDS,
  );

  app.post('/:postId/request-upload/', {
    schema: RequestUpload,
  }, async (req, res) => {
    const response = await service.requestUpload({
      userId: req.user.sub,
      postId: req.params.postId,
      mimeType: req.body.mimeType,
      sizeBytes: req.body.sizeBytes,
    });

    return res.code(200).send(response);
  });

  app.post('/:postId/:imageId/confirm', {
    schema: Confirm,
  }, async (req, res) => {
    await service.confirmUpload({
      userId: req.user.sub,
      postId: req.params.postId,
      imageId: req.params.imageId,
    });

    return res.code(204).send(null);
  });

  app.setErrorHandler((error, _req, res) => {
    if (error instanceof PostNotFound) {
      return res.code(404).send({
        error: 'NotFound',
        message: 'This post could not be found',
      } satisfies Static<typeof NotFound>);
    }

    throw error;
  });
};

export default router;

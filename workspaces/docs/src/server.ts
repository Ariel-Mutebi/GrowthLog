import * as Y from 'yjs';
import jwt from 'jsonwebtoken';
import { Server } from '@hocuspocus/server';
import { loadEnv } from '@growthlog/env';
import { createPrismaClient } from '@growthlog/db';
import * as drafts from '@growthlog/db/draft';

interface JWTPayload {
  sub: string;
  name: string;
}

const config = loadEnv(['DOCS_PORT', 'JWT_SECRET', 'DATABASE_URL']);
const prisma = createPrismaClient(config.DATABASE_URL);

const server = new Server({
  port: config.DOCS_PORT,
  debounce: 2000,
  maxDebounce: 10000,

  async onAuthenticate({ token, documentName, connectionConfig }) {
    let payload: JWTPayload;
    try {
      payload = jwt.verify(token, config.JWT_SECRET, { algorithms: ['HS256'] }) as JWTPayload;
    } catch {
      throw new Error('Invalid or expired token');
    }

    const access = await drafts.getAccess(prisma, {
      userId: payload.sub,
      draftId: documentName,
    });

    // Readers and commenters receive updates but can't write
    connectionConfig.readOnly = !drafts.atLeast(access, 'EDITOR');

    return { user: { id: payload.sub, name: payload.name } };
  },

  async onLoadDocument({ documentName, document }) {
    const content = await drafts.loadContent(prisma, documentName);
    if (content) Y.applyUpdate(document, content);
  },

  async onStoreDocument({ documentName, document }) {
    await drafts.storeContent(prisma, {
      id: documentName,
      content: Y.encodeStateAsUpdate(document),
    });
  },
});

server.listen();

import * as Y from 'yjs';
import jwt from 'jsonwebtoken';
import { Server } from '@hocuspocus/server';
import { loadEnv } from '@growthlog/env';
import { createPrismaClient } from '@growthlog/db';
import {
  getAccess,
  atLeast,
  storeContent,
  loadContent,
} from '@growthlog/db/draft';
import { getSettings as getUser } from '@growthlog/db/account';

const config = loadEnv(['DOCS_PORT', 'JWT_SECRET', 'DATABASE_URL']);
const prisma = createPrismaClient(config.DATABASE_URL);

function verifyToken (token: string) {
  try {
    const payload = jwt.verify(token, config.JWT_SECRET, { algorithms: ['HS256'] });

    if (typeof payload.sub !== 'string') {
      throw new Error();
    }

    return payload.sub;
  } catch {
    throw new Error('Invalid or expired token');
  }
}

const server = new Server({
  port: config.DOCS_PORT,
  debounce: 2000,
  maxDebounce: 10000,

  async onAuthenticate({ token, documentName, connectionConfig }) {
    const userId = verifyToken(token);

    const access = await getAccess(prisma, {
      userId,
      draftId: documentName,
    });

    if (!atLeast(access, 'READER')) throw new Error('Forbidden');

    // Readers and commenters receive updates but can't write
    connectionConfig.readOnly = !atLeast(access, 'EDITOR');

    const {
      forename,
      surname,
      avatarKey,
    } = await getUser(prisma, userId);

    return {
      user: {
        id: userId,
        forename,
        surname,
        avatarKey,
      },
    };
  },

  async onLoadDocument({ documentName, document }) {
    const content = await loadContent(prisma, documentName);
    if (content) Y.applyUpdate(document, content);
  },

  async onStoreDocument({ documentName, document }) {
    await storeContent(prisma, {
      id: documentName,
      content: Y.encodeStateAsUpdate(document),
    });
  },
});

server.listen();

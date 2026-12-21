import { loadEnv } from '@growthlog/env';
import { definePrismaConfig } from 'prisma/config';
import { defineConfig as ormConfig } from '@prisma/orm-postgres/config';
import pgvector from '@prisma/orm-extension-pgvector/control';

const { DATABASE_URL } = loadEnv(['DATABASE_URL']);

export default definePrismaConfig({
  orm: ormConfig({
    contract: './prisma/contract.prisma',
    extensions: [pgvector],
    db: {
      connection: DATABASE_URL,
    },
  }),
});

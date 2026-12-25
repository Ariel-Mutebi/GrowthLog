import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import pgvector from '@prisma/orm-extension-pgvector/runtime';
import pgTrgm from '@prisma/orm-postgres-contrib/pg_trgm/runtime';
import contractJson from '../prisma/contract.json' with { type: 'json' };

import type { Contract } from '../prisma/contract.js';
import type { PrismaClient } from './types.js';

const contract = contractFromJson<Contract>(contractJson);

export function createPrismaClient(connectionString: string): PrismaClient {
  return postgres({
    contract,
    url: connectionString,
    extensions: [pgvector, pgTrgm],
  });
}

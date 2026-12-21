import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import pgvector from '@prisma/orm-extension-pgvector/runtime';
import contractJson from '../prisma/contract.json' with { type: 'json' };

import type { Contract } from '../prisma/contract.d.js';
import type { PostgresClient } from '@prisma/orm-postgres/runtime';

const contract = contractFromJson<Contract>(contractJson);

export function createPrismaClient(connectionString: string): PostgresClient<Contract> {
  return postgres({
    contract,
    url: connectionString,
    extensions: [pgvector],
  });
}

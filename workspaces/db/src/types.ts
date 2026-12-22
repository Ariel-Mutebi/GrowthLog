import type { Contract } from '../prisma/contract.d.js';
import type { PostgresClient } from '@prisma/orm-postgres/runtime';

export type PrismaClient = PostgresClient<Contract>;

export interface PrismaError extends Error {
  readonly code: `${string}.${string}`;
  readonly why?: string;
  readonly fix?: string;
  readonly docsUrl?: string;
}

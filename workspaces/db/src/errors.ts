import { isStructuredError } from '@prisma/orm-postgres/runtime';
import type { PrismaError } from './types.js';

export function isPrismaError(error: unknown): error is PrismaError {
  return isStructuredError(error);
}

export function hasSqlState(
  error: unknown,
): error is Error & { sqlState: string } {
  return (
    error instanceof Error &&
    'sqlState' in error &&
    typeof error.sqlState === 'string'
  );
}

export function isUniqueConstraintError(error: unknown) {
  return hasSqlState(error) && error.sqlState === '23505';
}

export function isForeignKeyError(error: unknown) {
  return hasSqlState(error) && error.sqlState === '23503';
}

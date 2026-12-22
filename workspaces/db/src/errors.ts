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

/** 'User_username_key' -> 'username'. Undefined if it isn't a recognised unique violation. */
export function conflictedField(error: unknown): string | undefined {
  if (!isUniqueConstraintError(error)) return;
  const { constraint } = error as { constraint?: string };
  return constraint?.match(/^[^_]+_(.+)_key$/)?.[1];
}

export class UniqueConflictError extends Error {
  constructor(readonly field: string) {
    super();
  }
}

/** Runs a query, turning unique violations into UniqueConflictError. */
export async function withConflicts<T>(query: () => PromiseLike<T>): Promise<T> {
  try {
    return await query();
  } catch (error) {
    const field = conflictedField(error);

    if (field) {
      throw new UniqueConflictError(field);
    };

    throw error;
  }
}

export function isForeignKeyError(error: unknown) {
  return hasSqlState(error) && error.sqlState === '23503';
}

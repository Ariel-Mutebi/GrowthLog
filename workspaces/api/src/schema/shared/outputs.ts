import { Type } from '@sinclair/typebox';

// Prisma CUID V2
export const CUID = Type.String({
  pattern: '^[a-z][a-z0-9]{23}$',
});

export const Identifier = Type.Object({
  id: CUID,
});

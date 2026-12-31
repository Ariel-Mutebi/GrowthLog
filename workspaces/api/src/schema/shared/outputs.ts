import { Type } from '@sinclair/typebox';

// Prisma CUID V2
export const CUID = Type.String({
  pattern: '^[a-z][a-z0-9]{23}$',
});

export const Identity = Type.Object({
  id: CUID,
});

export const NullableString = Type.Union([
  Type.String(),
  Type.Null(),
]);

export const Slug = Type.String({
  pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$',
});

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

// TODO: give an appropriate regex
export const Slug = Type.String();

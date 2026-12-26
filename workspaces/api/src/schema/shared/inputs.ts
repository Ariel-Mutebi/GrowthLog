import { Type } from '@sinclair/typebox';

// Prisma CUID V2
export const CUID = Type.String({
  pattern: '^[a-z][a-z0-9]{23}$',
});

export const Slug = Type.String({
  minLength: 1,
  maxLength: 30,
  pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$',
});

export const Title = Type.String({
  minLength: 1,
  maxLength: 20,
});

export const Hook = Type.String({
  minLength: 1,
  maxLength: 120,
});

export const NameInput = Type.String({
  pattern: '^\\p{L}[\\p{L}\\p{M}]*(?:[ \'’-]\\p{L}[\\p{L}\\p{M}]*)*$',
  minLength: 2,
  maxLength: 10,
});

export const BioInput = Type.String({
  minLength: 2,
  maxLength: 200,
});

export const Code = Type.String({
  minLength: 6,
  maxLength: 6,
});

export const Token = Type.String({
  minLength: 64,
  maxLength: 64,
});

export const Username = Type.String({
  pattern: '^[a-z0-9](?:[a-z0-9]|[-._](?=[a-z0-9])){0,18}[a-z0-9]$',
});

export const Email = Type.String({ format: 'email' });
export const Password = Type.String({ minLength: 8 });

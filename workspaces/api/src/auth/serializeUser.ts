import type { PassportUser } from 'fastify';

export async function serializeUser(user: { id: string }) {
  return {
    id: user.id,
    issuedAt: Date.now(),
  } satisfies PassportUser;
};

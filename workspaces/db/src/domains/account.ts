import type { PrismaClient } from '../types.js';
import { withConflicts } from '../errors.js';

interface SignUpData {
  forename: string;
  surname: string;
  username: string;
  email: string;
  password: string;
}

/** Create an account */
export async function create(db: PrismaClient, data: SignUpData): Promise<void> {
  withConflicts(async () => {
    await db.orm.public.User.create(data);
  });
}

interface LoginData {
  id: string;
  password: string;
  deletedAt: Date | null;
}

/** Get credentials which are needed on login  */
export async function getLogin(db: PrismaClient, email: string): Promise<LoginData | null> {
  return await db.orm.public.User
    .where({ email })
    .select('id', 'password', 'deletedAt')
    .first();
}

/** Restore a soft-deleted account */
export async function restore(db: PrismaClient, id: string): Promise<void> {
  await db.orm.public.User
    .where({ id })
    .updateFirst({ deletedAt: null });
}

import type { PrismaClient } from '../types.js';
import { withConflicts } from '../errors.js';

interface SignUpData {
  forename: string;
  surname: string;
  username: string;
  email: string;
  password: string;
}

export async function create(db: PrismaClient, data: SignUpData) {
  withConflicts(async () => {
    await db.orm.public.User.create(data);
  });
}

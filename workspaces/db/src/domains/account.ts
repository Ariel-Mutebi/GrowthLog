import { withConflicts, InvalidCode } from '../errors.js';
import type { PrismaClient } from '../types.js';

/** Create an account */
export async function create(
  db: PrismaClient,
  data: {
    forename: string;
    surname: string;
    username: string;
    email: string;
    password: string;
  },
): Promise<void> {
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

/** Store an email verification code */
export async function storeCode(
  db: PrismaClient,
  data: {
    userId: string;
    hash: string;
    expiresAt: Date;
  },
): Promise<void> {
  const { userId, hash, expiresAt } = data;

  await db.orm.public.EmailVerificationCode.upsert({
    create: { userId, hash, expiresAt },
    update: { hash, expiresAt },
    conflictOn: { userId },
  });
}

/** Mark an account as having a verified email, throw if the code is invalid. */
export async function verifyEmail(
  db: PrismaClient,
  data: {
    userId: string;
    hash: string;
  },
): Promise<void> {
  await db.transaction(async (tx) => {
    const usedCode = await tx.orm.public.EmailVerificationCode
      .where(data)
      .where((code) => code.expiresAt.gt(new Date()))
      .deleteFirst();

    if (!usedCode) throw new InvalidCode();

    tx.orm.public.User
      .where({ id: data.userId })
      .updateFirst({ emailVerifiedAt: new Date() });
  });
}

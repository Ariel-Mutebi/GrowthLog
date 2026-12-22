import { withConflicts, InvalidCode } from '../errors.js';
import type { PrismaClient } from '../types.js';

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

interface CodeData {
  userId: string;
  hash: string;
  email: string;
  expiresAt: Date;
}

/** Store a code for an address, replacing any pending one. */
export async function storeCode(db: PrismaClient, data: CodeData): Promise<void> {
  const { userId, hash, email, expiresAt } = data;

  await db.orm.public.EmailVerificationCode.upsert({
    create: data,
    update: {
      hash,
      email,
      expiresAt,
    },
    conflictOn: { userId },
  });
}

interface VerificationData {
  userId: string;
  hash: string;
}

/**
 * Verify an email and set the account to use the new email, throw if code is invalid
 * or the email is already taken.
*/
export async function verifyEmail(db: PrismaClient, data: VerificationData): Promise<void> {
  withConflicts(async () => {
    await db.transaction(async (tx) => {
      const used = await tx.orm.public.EmailVerificationCode
        .where(data)
        .where((code) => code.expiresAt.gt(new Date()))
        .select('email')
        .deleteFirst();

      if (!used) throw new InvalidCode();

      await tx.orm.public.User
        .where({ id: data.userId })
        .updateFirst({
          email: used.email,
          emailVerifiedAt: new Date(),
        });
    });
  });
}

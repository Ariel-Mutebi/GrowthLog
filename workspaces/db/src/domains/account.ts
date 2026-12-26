import { withConflicts, InvalidCode, NotFound } from '../errors.js';
import type { PrismaClient } from '../types.js';

interface SignUpData {
  forename: string;
  surname: string;
  username: string;
  email: string;
  password: string;
}

/** Create an account. */
export async function create(db: PrismaClient, data: SignUpData): Promise<{ id: string }> {
  return await withConflicts(async () =>
    db.orm.public.User
      .select('id')
      .create(data),
  );
}

interface LoginData {
  id: string;
  password: string;
  deletedAt: Date | null;
}

/** Get data which is needed on login.  */
export async function getLogin(db: PrismaClient, email: string): Promise<LoginData | null> {
  return await db.orm.public.User
    .where({ email })
    .select('id', 'password', 'deletedAt')
    .first();
}

/** Restore a soft-deleted account. */
export async function restore(db: PrismaClient, id: string): Promise<void> {
  await db.orm.public.User
    .where({ id })
    .updateFirst({ deletedAt: null });
}

interface EmailVerificationRequest {
  userId: string;
  hash: string;
  email: string;
  expiresAt: Date;
}

/** Store an email verification code for an address, replacing any pending one. */
export async function requestEmailVerification(db: PrismaClient, data: EmailVerificationRequest): Promise<void> {
  const { userId, hash, email, expiresAt } = data;

  await db.orm.public.EmailVerification.upsert({
    create: data,
    update: {
      hash,
      email,
      expiresAt,
    },
    conflictOn: { userId },
  });
}

/**
 * Verify an email and set the account to use the new email, throw if code is invalid
 * or the email is already taken.
*/
export async function verifyEmail(db: PrismaClient, hash: string): Promise<void> {
  withConflicts(async () => {
    await db.transaction(async (tx) => {
      const used = await tx.orm.public.EmailVerification
        .where({ hash })
        .where((code) => code.expiresAt.gt(new Date()))
        .select('email', 'userId')
        .deleteFirst();

      if (!used) throw new InvalidCode();

      await tx.orm.public.User
        .where({ id: used.userId })
        .updateFirst({
          email: used.email,
          emailVerifiedAt: new Date(),
        });
    });
  });
}

export interface Profile {
  forename: string;
  surname: string;
  username: string;
  avatarKey: string | undefined;
  bio: string | null;
}

/** Base fields for a user profile. */
export const profileFragment = (db: PrismaClient) =>
  db.orm.public.User.fragment((user) => 
    user
      .select('id', 'forename', 'surname', 'username', 'bio')
      .include('avatar', (avatar) => avatar.include('image', (image) => image.select('key'))),
  );

export async function getProfile(db: PrismaClient, id: string): Promise<Profile> {
  const user = await db.orm.public.User
    .with(profileFragment(db))
    .where({ id })
    .first();
  
  if (!user) throw new NotFound();
  const { avatar, ...rest } = user;

  return {
    ...rest,
    avatarKey: avatar?.image?.key,
  };
}

export interface ProfileUpdateData {
  id: string;
  forename?: string;
  surname?: string;
  username?: string;
  bio?: string;
}

/** Update a user's first name, last name, username, and bio. */
export async function updateProfile(db: PrismaClient, data: ProfileUpdateData): Promise<void> {
  const { id, ...profileData } = data;

  await db.orm.public.User
    .where({ id })
    .updateFirst(profileData);
}

/** Get a user's current password (for authorising changes to password or email). */
export async function getPassword(db: PrismaClient, id: string): Promise<string> {
  const { password } = await db.orm.public.User
    .where({ id })
    .select('password')
    .firstOrThrow();

  return password;
}

interface UpdatePasswordData {
  id: string;
  password: string;
}

/** Update a user's password, revoke all sessions. */
export async function updatePassword(db: PrismaClient, data: UpdatePasswordData): Promise<void> {
  const { id, password } = data;

  await db.orm.public.User
    .where({ id })
    .updateFirst({
      password,
      sessionsRevokedAt: new Date(),
    });
}

type ResetPasswordRequest = Exclude<EmailVerificationRequest, 'email'>;

/** Store a password reset code, replacing any pending one (forgot password workflow). */
export async function requestPasswordRest(db: PrismaClient, data: ResetPasswordRequest): Promise<void> {
  const { userId, hash, expiresAt } = data;

  await db.orm.public.PasswordReset.upsert({
    create: data,
    update: {
      hash,
      expiresAt,
    },
    conflictOn: { userId },
  });
}

interface ResetPasswordData {
  hash: string;
  password: string;
}

/** Consume a reset password code and set a new password. */
export async function resetPassword(db: PrismaClient, data: ResetPasswordData): Promise<void> {
  const { hash, password } = data;

  await db.transaction(async (tx) => {
    const now = new Date();

    const used = await tx.orm.public.PasswordReset
      .where({ hash })
      .where((code) => code.expiresAt.gt(now))
      .select('userId')
      .deleteFirst();

    if (!used) throw new InvalidCode();

    await tx.orm.public.User
      .where({ id: used.userId })
      .updateFirst({
        password,
        emailVerifiedAt: now,
        sessionsRevokedAt: now,
      });
  });
}

/** Soft delete account. */
export async function softDelete(db: PrismaClient, id: string): Promise<void> {
  await db.orm.public.User
    .where({ id })
    .updateFirst({ deletedAt: new Date() });
}

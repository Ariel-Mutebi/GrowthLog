import { hash } from 'bcrypt';
import slugify from 'slugify';
import { UniqueConflictError } from '@growthlog/db';
import * as account from '@growthlog/db/account';
import { getAvatar } from '@growthlog/db/image';
import { CODE_WINDOW_MS, HASHING_ROUNDS } from './shared/constants.js';
import { assertStrongPassword, createCode, sha256 } from './shared/helpers.js';
import { EmailConflictError } from './shared/errors.js';
import { PasswordService } from './PasswordService.js';

import type { RedisClientType } from 'redis';
import type { PrismaClient } from '@growthlog/db';
import type { Emailer } from '@growthlog/jobs';
import type { Settings, ProfileUpdateData } from '@growthlog/db/account';

interface SignUpData {
  forename: string;
  surname: string;
  email: string;
  password: string;
}

interface EmailVerificationRequest {
  userId: string;
  email: string;
}

interface EmailChangeRequest {
  userId: string;
  newEmail: string;
  currentPassword: string;
}

interface ChangePasswordData {
  userId: string;
  newPassword: string;
  currentPassword: string;
}

interface PasswordResetRequest {
  userId: string;
  currentPassword: string;
}

interface PasswordResetData {
  code: string;
  newPassword: string;
}

export class AccountService {
  private readonly db: PrismaClient;
  private readonly emailer: Emailer;
  private readonly password: PasswordService;

  constructor (
    db: PrismaClient,
    emailer: Emailer,
    redis: RedisClientType,
    prefix = '',
  ) {
    this.db = db;
    this.emailer = emailer;
    this.password = new PasswordService(db, redis, prefix);
  }

  public async create(data: SignUpData): Promise<{ id: string }> {
    const { forename, surname, email, password } = data;

    assertStrongPassword(password);

    const usernameBase = slugify(`${forename} ${surname}`, { lower: true, strict: true });
    const normalisedEmail = email.toLocaleLowerCase();
    const hashedPassword = await hash(password, HASHING_ROUNDS);

    const createWithUsernameSuffix = async () => {
      try {
        return await account.create(this.db, {
          forename,
          surname,
          username: `${usernameBase}-${createCode(4)}`,
          email: normalisedEmail,
          password: hashedPassword,
        });
      } catch (error) {
        if (error instanceof UniqueConflictError) {
          if (error.field === 'username') {
            return createWithUsernameSuffix();
          }

          throw new EmailConflictError();
        }

        throw error;
      }
    };

    return createWithUsernameSuffix();    
  }

  public async requestEmailVerification(data: EmailVerificationRequest): Promise<void> {
    const { userId, email } = data;
    const code = createCode(6);

    await account.requestEmailVerification(this.db, {
      userId,
      email,
      hash: sha256(code),
      expiresAt: new Date(Date.now() + CODE_WINDOW_MS),
    });

    await this.emailer.sendVerificationEmail({ userId, code });
  }

  public async verifyEmail(code: string): Promise<void> {
    await account.verifyEmail(this.db, sha256(code));
  }

  public async getAvatarKey(userId: string): Promise<{ key: string }> {
    const { key } = await getAvatar(this.db, { userId });
    return { key };
  }

  public async getSettings(id: string): Promise<Settings> {
    return await account.getSettings(this.db, id);
  }

  public async updateProfile(data: ProfileUpdateData): Promise<void> {
    await account.updateProfile(this.db, data);
  }

  public async requestEmailChange(data: EmailChangeRequest): Promise<void> {
    const { userId, newEmail, currentPassword } = data;

    await this.password.verify(userId, currentPassword);

    const code = createCode(6);

    await account.requestEmailVerification(this.db, {
      userId,
      email: newEmail,
      hash: sha256(code),
      expiresAt: new Date(Date.now() + CODE_WINDOW_MS),
    });

    await this.emailer.sendChangeEmail({ userId, code });
  }

  public async changePassword(data: ChangePasswordData): Promise<void> {
    const { userId, currentPassword, newPassword } = data;

    await this.password.verify(userId, currentPassword);

    await account.updatePassword(this.db, {
      id: userId,
      password: newPassword,
    });
  }

  public async requestPasswordReset(data: PasswordResetRequest): Promise<void> {
    const { userId, currentPassword } = data;

    await this.password.verify(userId, currentPassword);

    const code = createCode(6);

    await account.requestPasswordReset(this.db, {
      userId,
      hash: sha256(code),
      expiresAt: new Date(Date.now() + CODE_WINDOW_MS),
    });

    await this.emailer.sendResetPassword({ userId, code });
  }

  public async resetPassword(data: PasswordResetData): Promise<void> {
    const { code, newPassword } = data;
    const hash = sha256(code);

    await account.resetPassword(this.db, {
      hash,
      password: newPassword,
    });
  }

  public async delete(userId: string): Promise<void> {
    await account.softDelete(this.db, userId);
  }
}

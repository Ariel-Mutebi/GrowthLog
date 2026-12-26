import { hash } from 'bcrypt';
import slugify from 'slugify';
import { UniqueConflictError } from '@growthlog/db';
import * as account from '@growthlog/db/account';
import { CODE_WINDOW_MILLISECONDS, HASHING_ROUNDS } from './shared/constants.js';
import { assertStrongPassword, createCode, sha256 } from './shared/helpers.js';
import { EmailConflictError } from './shared/errors.js';

import type { PrismaClient } from '@growthlog/db';
import type { Emailer } from '@growthlog/jobs';
import type { Profile, ProfileUpdateData } from '@growthlog/db/account';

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

export class AccountService {
  constructor (
    private readonly db: PrismaClient,
    private readonly emailer: Emailer,
  ) {}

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
      expiresAt: new Date(Date.now() + CODE_WINDOW_MILLISECONDS),
    });

    await this.emailer.sendVerificationEmail({ userId, code });
  }

  public async verifyEmail(code: string): Promise<void> {
    await account.verifyEmail(this.db, sha256(code));
  }

  public async getProfile(id: string): Promise<Profile> {
    return await account.getProfile(this.db, id);
  }

  public async updateProfile(data: ProfileUpdateData): Promise<void> {
    await account.updateProfile(this.db, data);
  }
}

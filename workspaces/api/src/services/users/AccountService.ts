import { hash } from 'bcrypt';
import slugify from 'slugify';
import { randomInt } from 'node:crypto';
import { UniqueConflictError, type PrismaClient } from '@growthlog/db';
import * as account from '@growthlog/db/account';
import { HASHING_ROUNDS } from './shared/constants.js';
import { assertStrongPassword } from './shared/password.js';
import { EmailConflictError } from './shared/errors.js';

interface SignUpData {
  forename: string;
  surname: string;
  email: string;
  password: string;
}

export class AccountService {
  constructor (private readonly db: PrismaClient) {}

  public async create(data: SignUpData): Promise<{ id: string }> {
    const { forename, surname, email, password } = data;

    assertStrongPassword(password);

    const usernameBase = slugify(`${forename} ${surname}`, { lower: true, strict: true });
    const normalisedEmail = email.toLocaleLowerCase();
    const hashedPassword = await hash(password, HASHING_ROUNDS);

    const createWithUsernameSuffix = async () => {
      const suffix = randomInt(1000, 10000);

      try {
        return await account.create(this.db, {
          forename,
          surname,
          username: `${usernameBase}-${suffix}`,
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
}

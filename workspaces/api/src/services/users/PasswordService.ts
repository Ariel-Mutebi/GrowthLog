import { compare } from 'bcrypt';
import { getPassword } from '@growthlog/db/account';
import { MAX_ATTEMPTS, LOCK_WINDOW_SECONDS } from './shared/constants.js';
import { ForbiddenError, AccountLockedError } from './shared/errors.js';

import type { PrismaClient } from '@growthlog/db';
import type { RedisClientType } from 'redis';

export class PasswordService {
  constructor(
    private readonly db: PrismaClient,
    private readonly redis: RedisClientType,
    private readonly prefix = '',
  ) {}

  private attemptsKey(userId: string) {
    return `${this.prefix}failed_password_check:${userId}`;
  }

  /** Resolves if the password is correct. Every attempt counts towards the lockout until one succeeds. */
  public async verify(userId: string, attempt: string): Promise<void> {
    const key = this.attemptsKey(userId);

    // Reserve the attempt before the slow compare, so parallel requests can't exceed the limit.
    const [attempts] = await this.redis
      .multi()
      .incr(key)
      .expire(key, LOCK_WINDOW_SECONDS, 'NX')
      .exec();

    if (Number(attempts) > MAX_ATTEMPTS) {
      throw new AccountLockedError();
    }

    const { password } = await getPassword(this.db, userId);
    const match = await compare(attempt, password);

    if (!match) {
      throw new ForbiddenError();
    }

    await this.redis.del(key);
  }
}

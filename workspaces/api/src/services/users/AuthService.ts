import { compare } from 'bcrypt';
import type { RedisClientType } from 'redis';
import type { PrismaClient } from '@growthlog/db';
import {
  DUMMY_HASH,
  RESTORE_WINDOW_MS,
  LOCK_WINDOW_SECONDS,
  MAX_ATTEMPTS,
} from './shared/constants.js';
import { getLogin, restore } from '@growthlog/db/account';

export type LoginResult =
  | { status: 'ok'; user: { id: string } }
  | { status: 'invalid' }
  | { status: 'locked' }
  | { status: 'expired' };

export type LoginFailure = Exclude<LoginResult, { status: 'ok' }>['status'];

export class AuthService {
  constructor(
    private readonly db: PrismaClient,
    private readonly redis: RedisClientType,
    private readonly prefix = '',
  ) { }

  private attemptsKey(email: string): string {
    return `${this.prefix}failed_login:${email}`;
  }

  async login(email: string, password: string): Promise<LoginResult> {
    email = email.toLocaleLowerCase();
    const key = this.attemptsKey(email);

    // Reserve the attempt before the slow compare, so parallel requests can't exceed the limit.
    const [attempts] = await this.redis
      .multi()
      .incr(key)
      .expire(key, LOCK_WINDOW_SECONDS, 'NX')
      .exec();

    if (Number(attempts) > MAX_ATTEMPTS) {
      return { status: 'locked' };
    }

    const user = await getLogin(this.db, email);

    // Timing attack hardening: always run compare, so response time is
    // consistent regardless of whether the email is registered.
    const match = await compare(password, user?.password ?? DUMMY_HASH);

    if (!user || !match) {
      return { status: 'invalid' };
    }

    await this.redis.del(key);

    // Soft-deleted accounts can be restored by logging back in within the recovery window.
    if (user.deletedAt) {
      if (user.deletedAt.getTime() < Date.now() - RESTORE_WINDOW_MS) {
        return { status: 'expired' };
      }

      await restore(this.db, user.id);
    }

    return {
      status: 'ok',
      user: { id: user.id },
    };
  }
}

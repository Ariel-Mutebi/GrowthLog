import type session from '@fastify/session';
import { RedisStore } from 'connect-redis';

/**
 * Checks the stored generation and writes in one step, so nothing can run in between.
 * KEYS[1] session key. ARGV: expected generation, new value, TTL in seconds, store id.
 */
const COMPARE_AND_SET = `
local current = redis.call('GET', KEYS[1])
if not current then return 0 end
local metadata = cjson.decode(current).__fastifySessionMetadata
local generation = metadata and metadata.generation or ARGV[4]
if generation ~= ARGV[1] then return 0 end
redis.call('SET', KEYS[1], ARGV[2], 'EX', ARGV[3])
return 1
`;

/** connect-redis store plus the `compareAndSet` that @fastify/session requires. */
export class AtomicRedisStore extends RedisStore {
  compareAndSet(
    ...[sessionStoreId, expectedGeneration, data, callback]: Parameters<session.SessionStore['compareAndSet']>
  ): void {
    const expires = data.cookie.expires;
    const ttl = expires ? Math.max(1, Math.ceil((expires.getTime() - Date.now()) / 1000)) : 86400;

    this.client
      .eval(COMPARE_AND_SET, {
        keys: [this.prefix + sessionStoreId],
        arguments: [expectedGeneration, JSON.stringify(data), String(ttl), sessionStoreId],
      })
      .then(
        (written) => {
          if (written === 1) return callback();
          callback(Object.assign(new Error('Session is missing or has changed'), { code: 'ENOENT' }));
        },
        (error) => callback(error),
      );
  }
}

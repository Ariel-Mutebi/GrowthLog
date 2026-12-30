import 'fastify';
import type { RedisClientType } from 'redis';
import type { Authenticator } from '@fastify/passport';
import type { PrismaClient } from '@growthlog/db';
import type { Emailer, Cleaner, Embedder } from '@growthlog/jobs';
import type { Config } from './config.ts';

declare module 'fastify' {
  interface FastifyInstance {
    auth: Authenticator;
    config: Config;
    emailer: Emailer;
    cleaner: Cleaner;
    embedder: Embedder;
    prisma: PrismaClient;
    redis: RedisClientType;
  }
  interface PassportUser {
    id: string;
    email: string;
    issuedAt: number; // when the session was issued (ms since epoch)
  }
}

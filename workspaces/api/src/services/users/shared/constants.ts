import { hashSync } from 'bcrypt';

export const HASHING_ROUNDS = 10;
export const DUMMY_HASH = hashSync('invalid', HASHING_ROUNDS);

export const MAX_ATTEMPTS = 5;
export const LOCK_WINDOW_SECONDS = 15 * 60;

export const CODE_WINDOW_MS = 10 * 60 * 1000;
export const RESTORE_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

import { zxcvbn } from 'zxcvbn-ts';
import slugifyLib from 'slugify';
import { randomInt, createHash } from 'node:crypto';
import { WeakPasswordError } from '../../errors.js';

/** Asserts that a password is at least a zxcvbn level 2 password. */
export function assertStrongPassword(password: string): void {
  const { score } = zxcvbn(password);

  if (score < 2) {
    throw new WeakPasswordError();
  }
}

export function slugify(text: string): string {
  return slugifyLib(text, { lower: true, strict: true });
}

/** Random numeric code with exactly `digits` digits (may start with 0) */
export function createCode(digits: number): string {
  if (!Number.isInteger(digits) || digits < 1 || digits > 14) {
    throw new RangeError('digits must be an integer from 1 to 14');
  }

  return randomInt(0, 10 ** digits).toString().padStart(digits, '0');
}

/** Hash using the SHA-256 algorithm. Ideal for short-lived, low-risk numeric codes. */
export function sha256(code: string) {
  return createHash('sha256').update(code).digest('hex');
}

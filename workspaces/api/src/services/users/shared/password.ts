import { zxcvbn } from 'zxcvbn-ts';
import { WeakPasswordError } from './errors.js';

export function assertStrongPassword(password: string): void {
  const { score, feedback } = zxcvbn(password);

  if (score < 2) {
    throw new WeakPasswordError(feedback.suggestions);
  }
}

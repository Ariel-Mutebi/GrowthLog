import { compileActionEmail } from '../compile.js';
import type { Email } from '../types.js';

interface ResetPasswordParams {
  name: string;
  url: string;
  expiresIn: string;
}

/** Lets a user choose a new password. */
export function resetPasswordMessage({ name, url, expiresIn }: ResetPasswordParams): Promise<Email> {
  return compileActionEmail({
    subject: 'Reset your GrowthLog password',
    preview: 'Choose a new password.',
    heading: 'Reset your password',
    body: `Hi, ${name}, we received a request to reset the password for your GrowthLog account. Click the button below to choose a new one.`,
    buttonLabel: 'Reset password',
    url,
    expiry: `This link expires in ${expiresIn} and can only be used once.`,
    footer: 'If you didn\'t ask for this, you can ignore this email. Your password won\'t change.',
  });
}

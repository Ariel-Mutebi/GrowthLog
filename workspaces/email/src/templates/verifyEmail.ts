import { compileCodeEmail } from '../compile.js';
import type { Email } from '../types.js';

export interface VerifyEmailParams {
  name: string;
  code: string;
  url: string;
  expiresIn: string;
}

/** Gives a new user a code for the onboarding screen, and a link. */
export function verifyEmailMessage({ name, code, url, expiresIn }: VerifyEmailParams): Promise<Email> {
  return compileCodeEmail({
    subject: `${code} is your GrowthLog verification code`,
    preview: 'Enter this code to finish setting up your account.',
    heading: 'Verify your email',
    body: `Hi ${name}, thanks for signing up for GrowthLog. Enter this code to finish setting up your account, or use the button below.`,
    code,
    buttonLabel: 'Verify email',
    url,
    expiry: `The code and link expire in ${expiresIn}.`,
    footer: 'If you didn\'t create a GrowthLog account, you can ignore this email.',
  });
}

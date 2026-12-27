import { compileActionEmail } from '../compile.js';
import type { Email } from '../types.js';

interface ChangeEmailParams {
  oldEmail: string;
  newEmail: string;
  url: string;
  expiresIn: string;
}

/** Sent to the new address to confirm an email change. */
export function changeEmailMessage({ oldEmail, newEmail, url, expiresIn }: ChangeEmailParams): Promise<Email> {
  return compileActionEmail({
    subject: 'Confirm your new email address',
    preview: 'Finish moving your GrowthLog account to this address.',
    heading: 'Confirm your new email',
    body: `You asked to change your GrowthLog email from ${oldEmail} to ${newEmail}. Your email won't change until you confirm it.`,
    buttonLabel: 'Confirm new email',
    url,
    expiry: `This link expires in ${expiresIn}.`,
    footer: 'If you didn\'t ask for this, you can ignore this email.',
  });
}

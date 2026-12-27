import { render } from '@faire/mjml-react/utils/render.js';
import type { ReactElement } from 'react';
import { ActionEmail } from './templates/ActionEmail.js';
import { CodeEmail } from './templates/CodeEmail.js';
import type { ActionEmailContent, CodeEmailContent, Email } from './types.js';

/** Renders markup to a sendable email. Throws on invalid MJML. */
async function compile(subject: string, markup: ReactElement, textBlocks: string[]): Promise<Email> {
  const { html, errors } = await render(markup, { validationLevel: 'strict' });

  if (errors && errors.length > 0) {
    throw new Error(`Invalid email markup: ${errors.map((error) => error.message).join(', ')}`);
  }

  return { subject, html, text: textBlocks.join('\n\n') };
}

/** An email that asks for one click. */
export function compileActionEmail(content: ActionEmailContent): Promise<Email> {
  return compile(content.subject, <ActionEmail {...content} />, [
    content.heading,
    content.body,
    `${content.buttonLabel}: ${content.url}`,
    content.expiry,
    content.footer,
  ]);
}

/** An email that carries a code to type in. */
export function compileCodeEmail(content: CodeEmailContent): Promise<Email> {
  return compile(content.subject, <CodeEmail {...content} />, [
    content.heading,
    content.body,
    content.code,
    `${content.buttonLabel}: ${content.url}`,
    content.expiry,
    content.footer,
  ]);
}

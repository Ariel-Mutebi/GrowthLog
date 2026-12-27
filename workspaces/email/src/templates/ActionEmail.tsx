import { ActionButton } from '../components/ActionButton.js';
import { FallbackLink } from '../components/FallbackLink.js';
import { Heading } from '../components/Heading.js';
import { Layout } from '../components/Layout.js';
import { Note } from '../components/Note.js';
import { Paragraph } from '../components/Paragraph.js';
import type { ActionEmailContent } from '../types.js';

/** The layout shared by every email that asks for one click. */
export function ActionEmail(content: ActionEmailContent) {
  return (
    <Layout title={content.subject} preview={content.preview} footer={content.footer}>
      <Heading>{content.heading}</Heading>
      <Paragraph>{content.body}</Paragraph>
      <ActionButton href={content.url}>{content.buttonLabel}</ActionButton>
      <Note>{content.expiry}</Note>
      <FallbackLink url={content.url} />
    </Layout>
  );
}

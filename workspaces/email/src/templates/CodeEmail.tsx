import { ActionButton } from '../components/ActionButton.js';
import { Code } from '../components/Code.js';
import { FallbackLink } from '../components/FallbackLink.js';
import { Heading } from '../components/Heading.js';
import { Layout } from '../components/Layout.js';
import { Note } from '../components/Note.js';
import { Paragraph } from '../components/Paragraph.js';
import type { CodeEmailContent } from '../types.js';

/** The layout for emails verified by typing a code or following a link. */
export function CodeEmail(content: CodeEmailContent) {
  return (
    <Layout title={content.subject} preview={content.preview} footer={content.footer}>
      <Heading>{content.heading}</Heading>
      <Paragraph>{content.body}</Paragraph>
      <Code>{content.code}</Code>
      <ActionButton href={content.url}>{content.buttonLabel}</ActionButton>
      <Note>{content.expiry}</Note>
      <FallbackLink url={content.url} />
    </Layout>
  );
}

import { MjmlDivider } from '@faire/mjml-react';
import { theme } from '../theme.js';
import { Note } from './Note.js';

/** The raw URL, for when the button fails. */
export function FallbackLink({ url }: { url: string }) {
  return (
    <>
      <MjmlDivider borderWidth="1px" borderColor={theme.colors.border} />
      <Note>
        Button not working? Paste this link into your browser:
        <br />
        <a href={url} style={{ color: theme.colors.link, wordBreak: 'break-all' }}>
          {url}
        </a>
      </Note>
    </>
  );
}

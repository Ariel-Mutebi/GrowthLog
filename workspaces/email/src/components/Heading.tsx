import { MjmlText } from '@faire/mjml-react';
import { theme } from '../theme.js';

/** The one-line title of an email. */
export function Heading({ children }: { children: string }) {
  return (
    <MjmlText fontSize="24px" fontWeight="bold" lineHeight="32px" color={theme.colors.text}>
      {children}
    </MjmlText>
  );
}

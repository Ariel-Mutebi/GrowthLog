import { MjmlText } from '@faire/mjml-react';
import { theme } from '../theme.js';

/** Body copy. */
export function Paragraph({ children }: { children: string }) {
  return (
    <MjmlText fontSize="16px" lineHeight="24px" color={theme.colors.body}>
      {children}
    </MjmlText>
  );
}

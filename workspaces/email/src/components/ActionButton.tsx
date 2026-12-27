import { MjmlButton } from '@faire/mjml-react';
import { theme } from '../theme.js';

/** The single call to action. */
export function ActionButton({ href, children }: { href: string; children: string }) {
  return (
    <MjmlButton
      href={href}
      align="left"
      backgroundColor={theme.colors.text}
      color={theme.colors.card}
      borderRadius="6px"
      fontSize="15px"
      fontWeight="bold"
      innerPadding="14px 24px"
    >
      {children}
    </MjmlButton>
  );
}

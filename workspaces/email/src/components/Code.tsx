import { MjmlText } from '@faire/mjml-react';
import { theme } from '../theme.js';

/** A one-time code, large and spaced for reading and copying. */
export function Code({ children }: { children: string }) {
  return (
    <MjmlText
      fontFamily={theme.codeFont}
      fontSize="32px"
      fontWeight="bold"
      letterSpacing="6px"
      lineHeight="40px"
      color={theme.colors.text}
      containerBackgroundColor={theme.colors.page}
      align="center"
      paddingTop="16px"
      paddingBottom="16px"
    >
      {children}
    </MjmlText>
  );
}

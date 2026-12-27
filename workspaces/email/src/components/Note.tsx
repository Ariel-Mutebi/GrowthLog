import { MjmlText } from '@faire/mjml-react';
import type { ReactNode } from 'react';
import { theme } from '../theme.js';

/** Small grey supporting text. */
export function Note({ children }: { children: ReactNode }) {
  return (
    <MjmlText fontSize="14px" lineHeight="20px" color={theme.colors.muted}>
      {children}
    </MjmlText>
  );
}

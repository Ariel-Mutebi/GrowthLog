import {
  Mjml,
  MjmlAll,
  MjmlAttributes,
  MjmlBody,
  MjmlColumn,
  MjmlHead,
  MjmlPreview,
  MjmlSection,
  MjmlText,
  MjmlTitle,
} from '@faire/mjml-react';
import type { ReactNode } from 'react';
import { theme } from '../theme.js';

interface LayoutProps {
  title: string;
  preview: string;
  footer: string;
  children: ReactNode;
}

/** The page frame: wordmark and content on a card, with a footer below. */
export function Layout({ title, preview, footer, children }: LayoutProps) {
  return (
    <Mjml>
      <MjmlHead>
        <MjmlTitle>{title}</MjmlTitle>
        <MjmlPreview>{preview}</MjmlPreview>
        <MjmlAttributes>
          <MjmlAll fontFamily={theme.font} />
        </MjmlAttributes>
      </MjmlHead>
      <MjmlBody width={theme.width} backgroundColor={theme.colors.page}>
        <MjmlSection
          backgroundColor={theme.colors.card}
          border={`1px solid ${theme.colors.border}`}
          borderRadius="8px"
          padding="40px 16px"
        >
          <MjmlColumn>
            <MjmlText fontSize="18px" fontWeight="bold" color={theme.colors.text} paddingBottom="22px">
              GrowthLog
            </MjmlText>
            {children}
          </MjmlColumn>
        </MjmlSection>
        <MjmlSection padding="12px 0">
          <MjmlColumn>
            <MjmlText align="center" fontSize="12px" lineHeight="18px" color={theme.colors.footer}>
              {footer}
            </MjmlText>
          </MjmlColumn>
        </MjmlSection>
      </MjmlBody>
    </Mjml>
  );
}

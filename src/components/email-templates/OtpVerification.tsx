import * as React from 'react';
import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from '@react-email/components';

import enMessages from '../../../messages/en.json';
import frMessages from '../../../messages/fr.json';
import ruMessages from '../../../messages/ru.json';

const dictionaries: Record<string, Record<string, string>> = {
  en: (enMessages as Record<string, any>)?.email_templates?.otp_verification ?? {},
  fr: (frMessages as Record<string, any>)?.email_templates?.otp_verification ?? {},
  ru: (ruMessages as Record<string, any>)?.email_templates?.otp_verification ?? {},
};

export const defaultTranslations = {
  subject: 'Your Verification Code is {otp}',
  preview: 'Your verification code is {otp}',
  title: 'Verification Code',
  body: 'Please use the following OTP to complete the action',
  expires_in: 'This code will expire in {minutes} minutes.',
  did_not_request: "If you didn't request this code, you can safely ignore this email.",
  company_name: 'Rental Cars Sri Lanka',
  all_rights_reserved: 'All rights reserved.',
};

export function getOtpTranslations(locale?: string) {
  const normLocale = (locale || 'en').toLowerCase().split('-')[0];
  const dict = dictionaries[normLocale] || dictionaries.en || {};
  const enDict = dictionaries.en || {};

  return {
    subject: dict.subject || enDict.subject || defaultTranslations.subject,
    preview: dict.preview || enDict.preview || defaultTranslations.preview,
    title: dict.title || enDict.title || defaultTranslations.title,
    body: dict.body || enDict.body || defaultTranslations.body,
    expires_in: dict.expires_in || enDict.expires_in || defaultTranslations.expires_in,
    did_not_request: dict.did_not_request || enDict.did_not_request || defaultTranslations.did_not_request,
    company_name: dict.company_name || enDict.company_name || defaultTranslations.company_name,
    all_rights_reserved: dict.all_rights_reserved || enDict.all_rights_reserved || defaultTranslations.all_rights_reserved,
  };
}

export type OtpVerificationProps = {
  otp?: string;
  locale?: string;
  expiryMinutes?: number;
};

export default function OtpVerification({
  otp,
  locale,
  expiryMinutes,
}: OtpVerificationProps) {
  const t = getOtpTranslations(locale);

  const previewText = otp ? t.preview.replace('{otp}', otp) : t.title;
  const expiresInText = expiryMinutes ? t.expires_in.replace('{minutes}', String(expiryMinutes)) : null;

  return (
    <Html>
      <Head />
      <Preview>{previewText}</Preview>
      <Body style={main}>
        <Container style={container}>
          {/* Logo Header */}
          <Section style={header}>
            <Img
              src="https://rcsl-web.vercel.app/images/common/logo-dark-rcsl.png"
              alt="Rental Cars Sri Lanka"
              width="140"
              height="auto"
              style={logo}
            />
          </Section>

          <Hr style={divider} />

          {/* Main Body */}
          <Section style={content}>
            <Heading style={heading}>{t.title}</Heading>

            <Text style={paragraph}>{t.body}</Text>

            {/* OTP Code Box */}
            <Section style={otpBox}>
              <Text style={otpText}>{otp}</Text>
            </Section>

            {expiresInText && (
              <Text style={noteText}>{expiresInText}</Text>
            )}

            <Text style={noteText}>{t.did_not_request}</Text>
          </Section>

          <Hr style={divider} />

          {/* Footer */}
          <Section style={footer}>
            <Text style={footerBrand}>{t.company_name}</Text>
            <Text style={footerLinks}>
              <Link href="https://rentalcarsrilanka.com" style={link}>
                rentalcarsrilanka.com
              </Link>
            </Text>
            <Text style={footerCopyright}>
              © {new Date().getFullYear()} {t.company_name}. {t.all_rights_reserved}
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

/* -------------------------------- Styles -------------------------------- */

const main: React.CSSProperties = {
  backgroundColor: '#FFFFFF',
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Ubuntu, sans-serif',
  padding: '40px 16px',
  margin: '0',
};

const container: React.CSSProperties = {
  backgroundColor: '#FFFFFF',
  margin: '0 auto',
  maxWidth: '560px',
  borderRadius: '8px',
  border: '1px solid #D9D9D9',
  padding: '36px 32px',
};

const header: React.CSSProperties = {
  textAlign: 'center' as const,
  paddingBottom: '8px',
};

const logo: React.CSSProperties = {
  margin: '0 auto',
  display: 'block',
  maxWidth: '140px',
  height: 'auto',
};

const divider: React.CSSProperties = {
  borderColor: '#D9D9D9',
  borderTop: '1px solid #D9D9D9',
  borderBottom: 'none',
  borderLeft: 'none',
  borderRight: 'none',
  margin: '24px 0',
};

const content: React.CSSProperties = {
  padding: '0',
};

const heading: React.CSSProperties = {
  fontSize: '20px',
  fontWeight: '700',
  color: '#1A1A1A',
  margin: '0 0 16px',
};

const paragraph: React.CSSProperties = {
  fontSize: '15px',
  lineHeight: '24px',
  color: '#333333',
  margin: '0 0 24px',
};

const otpBox: React.CSSProperties = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #D9D9D9',
  borderRadius: '6px',
  padding: '16px 20px',
  textAlign: 'center' as const,
  margin: '0 0 24px',
};

const otpText: React.CSSProperties = {
  fontSize: '32px',
  fontWeight: '700',
  color: '#761B6F',
  letterSpacing: '6px',
  margin: '0',
  fontFamily:
    'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
};

const noteText: React.CSSProperties = {
  fontSize: '13px',
  lineHeight: '20px',
  color: '#6B6B6B',
  margin: '0 0 8px',
};

const footer: React.CSSProperties = {
  textAlign: 'center' as const,
  paddingTop: '4px',
};

const footerBrand: React.CSSProperties = {
  fontSize: '13px',
  fontWeight: '600',
  color: '#333333',
  margin: '0 0 4px',
};

const footerLinks: React.CSSProperties = {
  fontSize: '12px',
  color: '#6B6B6B',
  margin: '0 0 8px',
};

const link: React.CSSProperties = {
  color: '#761B6F',
  textDecoration: 'none',
};

const footerCopyright: React.CSSProperties = {
  fontSize: '11px',
  color: '#6B6B6B',
  margin: '0',
};

import * as React from 'react';
import {
  Body,
  Button,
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
  en: (enMessages as Record<string, any>)?.email_templates?.welcome ?? {},
  fr: (frMessages as Record<string, any>)?.email_templates?.welcome ?? {},
  ru: (ruMessages as Record<string, any>)?.email_templates?.welcome ?? {},
};

export const defaultWelcomeTranslations = {
  subject: 'Welcome to Rental Cars Sri Lanka',
  preview: 'An admin has opened a reservation for you and an account has been created.',
  title: 'Welcome to Rental Cars Sri Lanka',
  body: 'An admin has opened a reservation for you and an account has been created. You can login to your account now.',
  login_button: 'Log In to Your Account',
  support_note: 'If you have any questions or need assistance, feel free to contact our support team.',
  company_name: 'Rental Cars Sri Lanka',
  all_rights_reserved: 'All rights reserved.',
};

export function getWelcomeTranslations(locale?: string) {
  const normLocale = (locale || 'en').toLowerCase().split('-')[0];
  const dict = dictionaries[normLocale] || dictionaries.en || {};
  const enDict = dictionaries.en || {};

  return {
    subject: dict.subject || enDict.subject || defaultWelcomeTranslations.subject,
    preview: dict.preview || enDict.preview || defaultWelcomeTranslations.preview,
    title: dict.title || enDict.title || defaultWelcomeTranslations.title,
    body: dict.body || enDict.body || defaultWelcomeTranslations.body,
    login_button: dict.login_button || enDict.login_button || defaultWelcomeTranslations.login_button,
    support_note: dict.support_note || enDict.support_note || defaultWelcomeTranslations.support_note,
    company_name: dict.company_name || enDict.company_name || defaultWelcomeTranslations.company_name,
    all_rights_reserved: dict.all_rights_reserved || enDict.all_rights_reserved || defaultWelcomeTranslations.all_rights_reserved,
  };
}

export type WelcomeProps = {
  locale?: string;
  loginUrl?: string;
  recipientName?: string;
};

export default function Welcome({
  locale,
  loginUrl,
  recipientName,
}: WelcomeProps) {
  const t = getWelcomeTranslations(locale);
  const targetLoginUrl = loginUrl || 'https://rentalcarsrilanka.com/login';

  return (
    <Html>
      <Head />
      <Preview>{t.preview}</Preview>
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

            {recipientName && (
              <Text style={greetingText}>{recipientName},</Text>
            )}

            <Text style={paragraph}>{t.body}</Text>

            {/* Login Action Button */}
            <Section style={buttonContainer}>
              <Button href={targetLoginUrl} style={button}>
                {t.login_button}
              </Button>
            </Section>

            <Text style={supportText}>{t.support_note}</Text>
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

const greetingText: React.CSSProperties = {
  fontSize: '15px',
  fontWeight: '600',
  color: '#1A1A1A',
  margin: '0 0 12px',
};

const paragraph: React.CSSProperties = {
  fontSize: '15px',
  lineHeight: '24px',
  color: '#333333',
  margin: '0 0 24px',
};

const buttonContainer: React.CSSProperties = {
  textAlign: 'center' as const,
  margin: '28px 0',
};

const button: React.CSSProperties = {
  backgroundColor: '#761B6F',
  border: '1px solid #D9D9D9',
  borderRadius: '6px',
  color: '#FFFFFF',
  fontSize: '15px',
  fontWeight: '600',
  textDecoration: 'none',
  textAlign: 'center' as const,
  display: 'inline-block',
  padding: '14px 28px',
};

const supportText: React.CSSProperties = {
  fontSize: '13px',
  lineHeight: '20px',
  color: '#6B6B6B',
  margin: '16px 0 0',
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

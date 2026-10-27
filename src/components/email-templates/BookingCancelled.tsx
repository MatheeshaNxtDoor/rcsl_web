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
  en: (enMessages as Record<string, any>)?.email_templates?.booking_cancelled ?? {},
  fr: (frMessages as Record<string, any>)?.email_templates?.booking_cancelled ?? {},
  ru: (ruMessages as Record<string, any>)?.email_templates?.booking_cancelled ?? {},
};

export const defaultBookingCancelledTranslations = {
  subject: 'Booking Cancelled: {booking_number}',
  preview: 'Your booking {booking_number} has been cancelled.',
  title: 'Your booking has been cancelled',
  body: 'Your booking {booking_number} has been successfully cancelled. Any eligible refunds will be processed according to our cancellation policy. We hope to welcome you on the road in Sri Lanka in the future.',
  booking_reference_label: 'Booking Reference',
  button: 'Book Another Vehicle',
  support_note:
    'If you have any questions regarding your cancellation or refund status, feel free to contact our support team.',
  company_name: 'Rental Cars Sri Lanka',
  all_rights_reserved: 'All rights reserved.',
};

export function getBookingCancelledTranslations(locale?: string) {
  const normLocale = (locale || 'en').toLowerCase().split('-')[0];
  const dict = dictionaries[normLocale] || dictionaries.en || {};
  const enDict = dictionaries.en || {};

  return {
    subject: dict.subject || enDict.subject || defaultBookingCancelledTranslations.subject,
    preview: dict.preview || enDict.preview || defaultBookingCancelledTranslations.preview,
    title: dict.title || enDict.title || defaultBookingCancelledTranslations.title,
    body: dict.body || enDict.body || defaultBookingCancelledTranslations.body,
    booking_reference_label:
      dict.booking_reference_label ||
      enDict.booking_reference_label ||
      defaultBookingCancelledTranslations.booking_reference_label,
    button: dict.button || enDict.button || defaultBookingCancelledTranslations.button,
    support_note:
      dict.support_note || enDict.support_note || defaultBookingCancelledTranslations.support_note,
    company_name:
      dict.company_name || enDict.company_name || defaultBookingCancelledTranslations.company_name,
    all_rights_reserved:
      dict.all_rights_reserved ||
      enDict.all_rights_reserved ||
      defaultBookingCancelledTranslations.all_rights_reserved,
  };
}

export type BookingCancelledProps = {
  bookingNumber?: string;
  recipientName?: string;
  browseUrl?: string;
  locale?: string;
};

export default function BookingCancelled({
  bookingNumber,
  recipientName,
  browseUrl,
  locale,
}: BookingCancelledProps) {
  const t = getBookingCancelledTranslations(locale);

  const num = bookingNumber || '';
  const previewText = t.preview.replace('{booking_number}', num).trim();
  const bodyText = t.body.replace('{booking_number}', num).trim();
  const targetBrowseUrl = browseUrl || 'https://rentalcarsrilanka.com';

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

            {recipientName && (
              <Text style={greetingText}>{recipientName},</Text>
            )}

            {bookingNumber && (
              <Section style={badgeBox}>
                <Text style={badgeLabel}>{t.booking_reference_label}</Text>
                <Text style={badgeValue}>{bookingNumber}</Text>
              </Section>
            )}

            <Text style={paragraph}>{bodyText}</Text>

            {/* Book Another Vehicle Action Button */}
            <Section style={buttonContainer}>
              <Button href={targetBrowseUrl} style={button}>
                {t.button}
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

const badgeBox: React.CSSProperties = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #D9D9D9',
  borderRadius: '6px',
  padding: '12px 16px',
  margin: '0 0 20px',
};

const badgeLabel: React.CSSProperties = {
  fontSize: '11px',
  fontWeight: '600',
  color: '#6B6B6B',
  textTransform: 'uppercase' as const,
  letterSpacing: '0.5px',
  margin: '0 0 4px',
};

const badgeValue: React.CSSProperties = {
  fontSize: '18px',
  fontWeight: '700',
  color: '#761B6F',
  margin: '0',
  fontFamily:
    'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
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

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
  en: (enMessages as Record<string, any>)?.email_templates?.document_rejected ?? {},
  fr: (frMessages as Record<string, any>)?.email_templates?.document_rejected ?? {},
  ru: (ruMessages as Record<string, any>)?.email_templates?.document_rejected ?? {},
};

export const defaultDocumentRejectedTranslations = {
  subject: 'Attention: Some of your documents have been rejected',
  preview: 'Attention: Some of your documents for booking {booking_number} have been rejected.',
  title: 'Attention! Some of your documents have been rejected',
  body: 'During our review of your online check-in submission, one or more documents could not be verified. Please review the details below and upload clear, valid replacements before your pick-up to ensure an expedited counter process.',
  booking_reference_label: 'Booking Reference',
  rejected_documents_label: 'Rejected Documents / Reason',
  default_reason: 'The uploaded document was unclear, expired, or did not match the reservation details.',
  button: 'Re-upload Documents',
  support_note: 'If you have any questions or need assistance, feel free to contact our support team.',
  company_name: 'Rental Cars Sri Lanka',
  all_rights_reserved: 'All rights reserved.',
};

export function getDocumentRejectedTranslations(locale?: string) {
  const normLocale = (locale || 'en').toLowerCase().split('-')[0];
  const dict = dictionaries[normLocale] || dictionaries.en || {};
  const enDict = dictionaries.en || {};

  return {
    subject: dict.subject || enDict.subject || defaultDocumentRejectedTranslations.subject,
    preview: dict.preview || enDict.preview || defaultDocumentRejectedTranslations.preview,
    title: dict.title || enDict.title || defaultDocumentRejectedTranslations.title,
    body: dict.body || enDict.body || defaultDocumentRejectedTranslations.body,
    booking_reference_label:
      dict.booking_reference_label ||
      enDict.booking_reference_label ||
      defaultDocumentRejectedTranslations.booking_reference_label,
    rejected_documents_label:
      dict.rejected_documents_label ||
      enDict.rejected_documents_label ||
      defaultDocumentRejectedTranslations.rejected_documents_label,
    default_reason:
      dict.default_reason ||
      enDict.default_reason ||
      defaultDocumentRejectedTranslations.default_reason,
    button: dict.button || enDict.button || defaultDocumentRejectedTranslations.button,
    support_note:
      dict.support_note || enDict.support_note || defaultDocumentRejectedTranslations.support_note,
    company_name:
      dict.company_name || enDict.company_name || defaultDocumentRejectedTranslations.company_name,
    all_rights_reserved:
      dict.all_rights_reserved ||
      enDict.all_rights_reserved ||
      defaultDocumentRejectedTranslations.all_rights_reserved,
  };
}

export type DocumentRejectedProps = {
  bookingNumber?: string;
  recipientName?: string;
  rejectionReason?: string;
  rejectedDocuments?: string[];
  reuploadUrl?: string;
  locale?: string;
};

export default function DocumentRejected({
  bookingNumber,
  recipientName,
  rejectionReason,
  rejectedDocuments,
  reuploadUrl,
  locale,
}: DocumentRejectedProps) {
  const t = getDocumentRejectedTranslations(locale);

  const num = bookingNumber || '';
  const previewText = t.preview.replace('{booking_number}', num).trim();
  const targetReuploadUrl =
    reuploadUrl ||
    (num
      ? `https://rentalcarsrilanka.com/booking/online-check-in/${num}`
      : 'https://rentalcarsrilanka.com/booking/online-check-in');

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

            <Text style={paragraph}>{t.body}</Text>

            {/* Rejection Details Box */}
            {(rejectionReason || (rejectedDocuments && rejectedDocuments.length > 0)) && (
              <Section style={reasonBox}>
                <Text style={reasonLabel}>{t.rejected_documents_label}</Text>
                {rejectedDocuments && rejectedDocuments.length > 0 ? (
                  rejectedDocuments.map((doc, idx) => (
                    <Text key={idx} style={reasonItem}>
                      • {doc}
                    </Text>
                  ))
                ) : (
                  <Text style={reasonText}>{rejectionReason || t.default_reason}</Text>
                )}
              </Section>
            )}

            {/* Re-upload Action Button */}
            <Section style={buttonContainer}>
              <Button href={targetReuploadUrl} style={button}>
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
  margin: '0 0 20px',
};

const reasonBox: React.CSSProperties = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #D9D9D9',
  borderRadius: '6px',
  padding: '14px 18px',
  margin: '0 0 24px',
};

const reasonLabel: React.CSSProperties = {
  fontSize: '12px',
  fontWeight: '600',
  color: '#1A1A1A',
  margin: '0 0 6px',
};

const reasonText: React.CSSProperties = {
  fontSize: '14px',
  lineHeight: '20px',
  color: '#6B6B6B',
  margin: '0',
};

const reasonItem: React.CSSProperties = {
  fontSize: '14px',
  lineHeight: '22px',
  color: '#6B6B6B',
  margin: '2px 0',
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

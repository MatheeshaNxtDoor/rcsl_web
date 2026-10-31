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

export type AdminNewCheckinNotificationProps = {
  bookingNumber: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  documentCount?: number;
  reviewUrl?: string;
};

export default function AdminNewCheckinNotification({
  bookingNumber,
  customerName,
  customerEmail,
  customerPhone,
  documentCount,
  reviewUrl = 'https://rentalcarsrilanka.com/en/admin/check-ins',
}: AdminNewCheckinNotificationProps) {
  const previewText = `New online check-in request for booking ${bookingNumber}`;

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

          {/* Main Content */}
          <Section style={content}>
            <Heading style={heading}>New Online Check-In Request</Heading>
            <Text style={introText}>
              A customer has submitted identity documents for online check-in verification.
            </Text>

            {/* Booking & Customer Details Box */}
            <Section style={badgeBox}>
              <Text style={badgeLabel}>BOOKING REFERENCE</Text>
              <Text style={badgeValue}>#{bookingNumber}</Text>
            </Section>

            <Section style={infoBox}>
              <Text style={infoTitle}>Customer Information</Text>
              {customerName && (
                <Text style={infoRow}>
                  <strong>Name:</strong> {customerName}
                </Text>
              )}
              {customerEmail && (
                <Text style={infoRow}>
                  <strong>Email:</strong> {customerEmail}
                </Text>
              )}
              {customerPhone && (
                <Text style={infoRow}>
                  <strong>Phone:</strong> {customerPhone}
                </Text>
              )}
              {documentCount !== undefined && (
                <Text style={infoRow}>
                  <strong>Documents Uploaded:</strong> {documentCount}
                </Text>
              )}
            </Section>

            {/* CTA to Admin Dashboard */}
            <Section style={buttonContainer}>
              <Button href={reviewUrl} style={button}>
                Review Check-in in Admin Dashboard
              </Button>
            </Section>

            <Text style={noteText}>
              Please verify the submitted documents (driver&apos;s license, IDP, passport) and approve or reject them to complete the customer&apos;s check-in process.
            </Text>
          </Section>

          <Hr style={divider} />

          {/* Footer */}
          <Section style={footer}>
            <Text style={footerBrand}>Rental Cars Sri Lanka - Admin Notifications</Text>
            <Text style={footerLinks}>
              <Link href="https://rentalcarsrilanka.com" style={link}>
                rentalcarsrilanka.com
              </Link>
            </Text>
            <Text style={footerCopyright}>
              © {new Date().getFullYear()} Rental Cars Sri Lanka. All rights reserved.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

/* -------------------------------- Styles -------------------------------- */

const main: React.CSSProperties = {
  backgroundColor: '#F8F9FA',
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
  border: '1px solid #E5E7EB',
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
  borderColor: '#E5E7EB',
  margin: '24px 0',
};

const content: React.CSSProperties = {
  padding: '0',
};

const heading: React.CSSProperties = {
  color: '#111827',
  fontSize: '22px',
  fontWeight: '700',
  lineHeight: '1.3',
  margin: '0 0 12px 0',
  textAlign: 'center' as const,
};

const introText: React.CSSProperties = {
  color: '#4B5563',
  fontSize: '15px',
  lineHeight: '1.6',
  margin: '0 0 20px 0',
  textAlign: 'center' as const,
};

const badgeBox: React.CSSProperties = {
  backgroundColor: '#FAF5F9',
  border: '1px solid #F3E8F3',
  borderRadius: '8px',
  padding: '14px 18px',
  textAlign: 'center' as const,
  margin: '0 0 20px 0',
};

const badgeLabel: React.CSSProperties = {
  color: '#601B59',
  fontSize: '11px',
  fontWeight: '600',
  letterSpacing: '0.08em',
  margin: '0 0 4px 0',
};

const badgeValue: React.CSSProperties = {
  color: '#601B59',
  fontSize: '22px',
  fontWeight: '700',
  margin: '0',
  letterSpacing: '0.02em',
};

const infoBox: React.CSSProperties = {
  backgroundColor: '#F9FAFB',
  border: '1px solid #E5E7EB',
  borderRadius: '8px',
  padding: '16px 20px',
  margin: '0 0 24px 0',
};

const infoTitle: React.CSSProperties = {
  color: '#111827',
  fontSize: '13px',
  fontWeight: '600',
  textTransform: 'uppercase' as const,
  letterSpacing: '0.05em',
  margin: '0 0 10px 0',
};

const infoRow: React.CSSProperties = {
  color: '#374151',
  fontSize: '14px',
  lineHeight: '1.6',
  margin: '4px 0',
};

const buttonContainer: React.CSSProperties = {
  textAlign: 'center' as const,
  margin: '28px 0',
};

const button: React.CSSProperties = {
  backgroundColor: '#601B59',
  color: '#FFFFFF',
  fontSize: '15px',
  fontWeight: '600',
  textDecoration: 'none',
  textAlign: 'center' as const,
  borderRadius: '6px',
  padding: '13px 26px',
  display: 'inline-block',
};

const noteText: React.CSSProperties = {
  color: '#6B7280',
  fontSize: '13px',
  lineHeight: '1.5',
  margin: '0 0 8px 0',
  textAlign: 'center' as const,
};

const footer: React.CSSProperties = {
  textAlign: 'center' as const,
};

const footerBrand: React.CSSProperties = {
  color: '#601B59',
  fontSize: '13px',
  fontWeight: '600',
  margin: '0 0 6px 0',
};

const footerLinks: React.CSSProperties = {
  margin: '0 0 6px 0',
};

const link: React.CSSProperties = {
  color: '#601B59',
  fontSize: '13px',
  textDecoration: 'none',
};

const footerCopyright: React.CSSProperties = {
  color: '#9CA3AF',
  fontSize: '12px',
  margin: '0',
};

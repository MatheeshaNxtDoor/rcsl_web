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

export type AdminPendingBookingNotificationProps = {
  bookingNumber: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  totalAmount?: string;
  pickUpDate?: string;
  returnDate?: string;
  pickUpLocation?: string;
  returnLocation?: string;
  flightNumber?: string | null;
  adminUrl?: string;
};

export default function AdminPendingBookingNotification({
  bookingNumber,
  customerName,
  customerEmail,
  customerPhone,
  totalAmount,
  pickUpDate,
  returnDate,
  pickUpLocation,
  returnLocation,
  flightNumber,
  adminUrl = 'https://rentalcarsrilanka.com/en/admin/carts',
}: AdminPendingBookingNotificationProps) {
  const previewText = `New pending booking #${bookingNumber} requires agent follow-up (exceeds $2,000 limit)`;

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
            <Heading style={heading}>Pending Booking Requires Follow-up</Heading>
            <Text style={introText}>
              A customer has placed a booking that exceeds the $2,000 USD online payment gateway limit. The reservation has been saved as <strong>Pending</strong>, and the customer has been informed that a support agent will contact them directly to arrange payment.
            </Text>

            {/* Booking Reference Badge */}
            <Section style={badgeBox}>
              <Text style={badgeLabel}>BOOKING REFERENCE</Text>
              <Text style={badgeValue}>#{bookingNumber}</Text>
              <Text style={badgeStatus}>STATUS: PENDING (OFFLINE PAYMENT)</Text>
            </Section>

            {/* Customer Details Box */}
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
            </Section>

            {/* Booking Details Box */}
            <Section style={infoBox}>
              <Text style={infoTitle}>Rental Details</Text>
              {totalAmount && (
                <Text style={infoRow}>
                  <strong>Total Value:</strong> {totalAmount}
                </Text>
              )}
              {pickUpDate && (
                <Text style={infoRow}>
                  <strong>Pick-up:</strong> {pickUpDate}
                </Text>
              )}
              {returnDate && (
                <Text style={infoRow}>
                  <strong>Return:</strong> {returnDate}
                </Text>
              )}
              {pickUpLocation && (
                <Text style={infoRow}>
                  <strong>Pick-up Location:</strong> {pickUpLocation}
                </Text>
              )}
              {returnLocation && (
                <Text style={infoRow}>
                  <strong>Return Location:</strong> {returnLocation}
                </Text>
              )}
              {flightNumber && (
                <Text style={infoRow}>
                  <strong>Flight Number:</strong> {flightNumber}
                </Text>
              )}
            </Section>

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
              &copy; {new Date().getFullYear()} Rental Cars Sri Lanka. All rights reserved.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

/* -------------------------------------------------------------------------- */
/* STYLES                                                                     */
/* -------------------------------------------------------------------------- */

const main: React.CSSProperties = {
  backgroundColor: '#F9FAFB',
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, "Helvetica Neue", sans-serif',
  margin: '0',
  padding: '0',
};

const container: React.CSSProperties = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #E5E7EB',
  borderRadius: '8px',
  margin: '40px auto',
  maxWidth: '600px',
  padding: '32px 24px',
};

const header: React.CSSProperties = {
  textAlign: 'center' as const,
  paddingBottom: '8px',
};

const logo: React.CSSProperties = {
  display: 'inline-block',
  margin: '0 auto',
};

const divider: React.CSSProperties = {
  borderColor: '#E5E7EB',
  margin: '20px 0',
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
  fontSize: '20px',
  fontWeight: '700',
  margin: '0 0 4px 0',
};

const badgeStatus: React.CSSProperties = {
  color: '#8B0000',
  fontSize: '12px',
  fontWeight: '700',
  letterSpacing: '0.05em',
  margin: '0',
};

const infoBox: React.CSSProperties = {
  backgroundColor: '#F9FAFB',
  border: '1px solid #E5E7EB',
  borderRadius: '8px',
  padding: '16px 20px',
  margin: '0 0 16px 0',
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

const actionBox: React.CSSProperties = {
  backgroundColor: '#FFFBEB',
  border: '1px solid #FDE68A',
  borderRadius: '8px',
  padding: '16px 20px',
  margin: '0 0 24px 0',
};

const actionTitle: React.CSSProperties = {
  color: '#92400E',
  fontSize: '13px',
  fontWeight: '700',
  textTransform: 'uppercase' as const,
  letterSpacing: '0.05em',
  margin: '0 0 8px 0',
};

const actionText: React.CSSProperties = {
  color: '#78350F',
  fontSize: '13px',
  lineHeight: '1.6',
  margin: '0',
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

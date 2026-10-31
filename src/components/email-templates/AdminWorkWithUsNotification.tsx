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

export type AdminWorkWithUsNotificationProps = {
  fullName: string;
  email: string;
  phone?: string | null;
  companyName?: string | null;
  companyType: string;
  website?: string | null;
  message: string;
  adminUrl?: string;
};

export default function AdminWorkWithUsNotification({
  fullName,
  email,
  phone,
  companyName,
  companyType,
  website,
  message,
  adminUrl = 'https://rentalcarsrilanka.com/en/admin/work-with-us',
}: AdminWorkWithUsNotificationProps) {
  const previewText = `New partnership / work-with-us application from ${fullName}${companyName ? ` (${companyName})` : ''}`;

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
            <Heading style={heading}>New Partnership Application</Heading>
            <Text style={introText}>
              A potential partner or business has submitted a &quot;Work With Us&quot; application.
            </Text>

            {/* Applicant Info Badge */}
            <Section style={badgeBox}>
              <Text style={badgeLabel}>APPLICANT</Text>
              <Text style={badgeValue}>{fullName}</Text>
              {companyName && (
                <Text style={badgeCompany}>
                  {companyName} • {companyType}
                </Text>
              )}
            </Section>

            {/* Business & Contact Details */}
            <Section style={infoBox}>
              <Text style={infoTitle}>Partner Details</Text>
              <Text style={infoRow}>
                <strong>Email:</strong> {email}
              </Text>
              {phone && (
                <Text style={infoRow}>
                  <strong>Phone:</strong> {phone}
                </Text>
              )}
              {companyName && (
                <Text style={infoRow}>
                  <strong>Company:</strong> {companyName}
                </Text>
              )}
              <Text style={infoRow}>
                <strong>Company Type / Industry:</strong> {companyType}
              </Text>
              {website && (
                <Text style={infoRow}>
                  <strong>Website:</strong>{' '}
                  <Link href={website.startsWith('http') ? website : `https://${website}`} style={link}>
                    {website}
                  </Link>
                </Text>
              )}
            </Section>

            {/* Proposal / Message Body */}
            <Section style={messageBox}>
              <Text style={infoTitle}>Proposal / Message</Text>
              <Text style={messageContent}>{message}</Text>
            </Section>

            {/* CTA Button */}
            <Section style={buttonContainer}>
              <Button href={adminUrl} style={button}>
                View in Admin Work With Us
              </Button>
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
  fontSize: '18px',
  fontWeight: '700',
  margin: '0 0 4px 0',
};

const badgeCompany: React.CSSProperties = {
  color: '#4B5563',
  fontSize: '13px',
  fontWeight: '500',
  margin: '0',
};

const infoBox: React.CSSProperties = {
  backgroundColor: '#F9FAFB',
  border: '1px solid #E5E7EB',
  borderRadius: '8px',
  padding: '16px 20px',
  margin: '0 0 16px 0',
};

const messageBox: React.CSSProperties = {
  backgroundColor: '#FFFFFF',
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

const messageContent: React.CSSProperties = {
  color: '#374151',
  fontSize: '14px',
  lineHeight: '1.6',
  whiteSpace: 'pre-wrap' as const,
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

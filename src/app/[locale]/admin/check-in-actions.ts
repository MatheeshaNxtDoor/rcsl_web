'use server';

import * as React from 'react';
import { and, eq, sql } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { Resend } from 'resend';

import { db } from '@/db';
import {
    bookings,
    customerProfiles,
    neonAuthUsers,
    onlineCheckInDocuments,
    onlineCheckIns,
    savedCarts,
} from '@/db/schema';
import { checkAdmin } from '@/lib/auth/admin';
import { getReservationLocations } from '@/lib/hq-api/location-fetcher';
import DocumentRejected, {
    getDocumentRejectedTranslations,
} from '@/components/email-templates/DocumentRejected';
import CheckinApproved, {
    getCheckinApprovedTranslations,
} from '@/components/email-templates/CheckinApproved';

function formatDocType(type: string): string {
    return type
        .split('_')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
}

function getBaseUrl(): string {
    if (process.env.PUBLIC_DOMAIN) {
        return process.env.PUBLIC_DOMAIN.startsWith('http')
            ? process.env.PUBLIC_DOMAIN
            : `https://${process.env.PUBLIC_DOMAIN}`;
    }
    return 'https://rentalcarssrilanka.com';
}

export async function sendDocumentRejection(documentId: string) {
    try {
        const [doc] = await db
            .select({
                document: onlineCheckInDocuments,
                checkIn: onlineCheckIns,
                booking: bookings,
                cart: savedCarts,
                customer: customerProfiles,
                user: neonAuthUsers,
            })
            .from(onlineCheckInDocuments)
            .innerJoin(onlineCheckIns, eq(onlineCheckInDocuments.onlineCheckInId, onlineCheckIns.id))
            .innerJoin(bookings, eq(onlineCheckIns.bookingId, bookings.id))
            .innerJoin(savedCarts, eq(bookings.cartId, savedCarts.id))
            .leftJoin(customerProfiles, eq(savedCarts.customerId, customerProfiles.id))
            .leftJoin(neonAuthUsers, sql`${customerProfiles.authUserId} = ${neonAuthUsers.id}::text`)
            .where(eq(onlineCheckInDocuments.id, documentId))
            .limit(1);

        if (!doc) {
            console.warn(`[sendDocumentRejection] Document ${documentId} not found.`);
            return { success: false, error: 'Document not found' };
        }

        const recipientEmail = String(doc.user?.email ?? '').trim().toLowerCase();
        if (!recipientEmail) {
            console.warn(`[sendDocumentRejection] No email found for document ${documentId}`);
            return { success: false, error: 'Recipient email not found' };
        }

        if (!process.env.RESEND_API_KEY) {
            console.warn(`[sendDocumentRejection] RESEND_API_KEY not configured.`);
            return { success: false, error: 'Email service not configured' };
        }

        const bookingNumber = doc.booking.bookingNumber || doc.booking.id;
        const recipientName = [doc.customer?.firstName, doc.customer?.lastName].filter(Boolean).join(' ') || undefined;
        const rejectionReason = doc.document.rejectedReason || 'Document rejected by administrator';

        // Query all currently rejected documents for this check-in so customer sees the complete list
        const rejectedDocs = await db
            .select({ documentType: onlineCheckInDocuments.documentType })
            .from(onlineCheckInDocuments)
            .where(
                and(
                    eq(onlineCheckInDocuments.onlineCheckInId, doc.checkIn.id),
                    eq(onlineCheckInDocuments.status, 'rejected'),
                ),
            );

        const rejectedDocuments = rejectedDocs.length > 0
            ? rejectedDocs.map((d) => formatDocType(d.documentType))
            : [formatDocType(doc.document.documentType)];

        const baseUrl = getBaseUrl();
        const reuploadUrl = `${baseUrl}/booking/online-check-in/${doc.booking.id}`;

        const userLocale = 'en';
        const translations = getDocumentRejectedTranslations(userLocale);
        const subject = translations.subject.includes('{booking_number}')
            ? translations.subject.replace('{booking_number}', bookingNumber)
            : `${translations.subject} - Booking ${bookingNumber}`;

        const resend = new Resend(process.env.RESEND_API_KEY);
        const fromEmail =
            process.env.RESEND_FROM_EMAIL ||
            'Rental Cars Sri Lanka <reservations@rentalcarsrilanka.com>';

        const emailResult = await resend.emails.send({
            from: fromEmail,
            to: recipientEmail,
            subject,
            react: React.createElement(DocumentRejected, {
                bookingNumber,
                recipientName,
                rejectionReason,
                rejectedDocuments,
                reuploadUrl,
                locale: userLocale,
            }),
        });

        console.log(`[sendDocumentRejection] Sent document rejection email for doc ${documentId}:`, emailResult);
        return { success: true, emailId: emailResult.data?.id };
    } catch (error) {
        console.error(`[sendDocumentRejection] Failed to send email for doc ${documentId}:`, error);
        return { success: false, error: 'Failed to send rejection email' };
    }
}

export async function sendCheckInRejection(checkInId: string) {
    try {
        const [row] = await db
            .select({
                checkIn: onlineCheckIns,
                booking: bookings,
                cart: savedCarts,
                customer: customerProfiles,
                user: neonAuthUsers,
            })
            .from(onlineCheckIns)
            .innerJoin(bookings, eq(onlineCheckIns.bookingId, bookings.id))
            .innerJoin(savedCarts, eq(bookings.cartId, savedCarts.id))
            .leftJoin(customerProfiles, eq(savedCarts.customerId, customerProfiles.id))
            .leftJoin(neonAuthUsers, sql`${customerProfiles.authUserId} = ${neonAuthUsers.id}::text`)
            .where(eq(onlineCheckIns.id, checkInId))
            .limit(1);

        if (!row) {
            console.warn(`[sendCheckInRejection] Check-in ${checkInId} not found.`);
            return { success: false, error: 'Check-in not found' };
        }

        const recipientEmail = String(row.user?.email ?? '').trim().toLowerCase();
        if (!recipientEmail) {
            console.warn(`[sendCheckInRejection] No email found for check-in ${checkInId}`);
            return { success: false, error: 'Recipient email not found' };
        }

        if (!process.env.RESEND_API_KEY) {
            console.warn(`[sendCheckInRejection] RESEND_API_KEY not configured.`);
            return { success: false, error: 'Email service not configured' };
        }

        const bookingNumber = row.booking.bookingNumber || row.booking.id;
        const recipientName = [row.customer?.firstName, row.customer?.lastName].filter(Boolean).join(' ') || undefined;

        const rejectedDocs = await db
            .select({
                documentType: onlineCheckInDocuments.documentType,
                rejectedReason: onlineCheckInDocuments.rejectedReason,
            })
            .from(onlineCheckInDocuments)
            .where(
                and(
                    eq(onlineCheckInDocuments.onlineCheckInId, checkInId),
                    eq(onlineCheckInDocuments.status, 'rejected'),
                ),
            );

        const rejectedDocuments = rejectedDocs.length > 0
            ? rejectedDocs.map((d) => formatDocType(d.documentType))
            : ['Check-in Verification Documents'];

        const rejectionReason =
            rejectedDocs.find((d) => d.rejectedReason)?.rejectedReason ||
            'Check-in was rejected by administrator';

        const baseUrl = getBaseUrl();
        const reuploadUrl = `${baseUrl}/booking/online-check-in/${row.booking.id}`;

        const userLocale = 'en';
        const translations = getDocumentRejectedTranslations(userLocale);
        const subject = translations.subject.includes('{booking_number}')
            ? translations.subject.replace('{booking_number}', bookingNumber)
            : `${translations.subject} - Booking ${bookingNumber}`;

        const resend = new Resend(process.env.RESEND_API_KEY);
        const fromEmail =
            process.env.RESEND_FROM_EMAIL ||
            'Rental Cars Sri Lanka <reservations@rentalcarsrilanka.com>';

        const emailResult = await resend.emails.send({
            from: fromEmail,
            to: recipientEmail,
            subject,
            react: React.createElement(DocumentRejected, {
                bookingNumber,
                recipientName,
                rejectionReason,
                rejectedDocuments,
                reuploadUrl,
                locale: userLocale,
            }),
        });

        console.log(`[sendCheckInRejection] Sent check-in rejection email for ${checkInId}:`, emailResult);
        return { success: true, emailId: emailResult.data?.id };
    } catch (error) {
        console.error(`[sendCheckInRejection] Failed to send email for check-in ${checkInId}:`, error);
        return { success: false, error: 'Failed to send check-in rejection email' };
    }
}

export async function sendCheckInApproved(checkInId: string) {
    try {
        const [row] = await db
            .select({
                checkIn: onlineCheckIns,
                booking: bookings,
                cart: savedCarts,
                customer: customerProfiles,
                user: neonAuthUsers,
            })
            .from(onlineCheckIns)
            .innerJoin(bookings, eq(onlineCheckIns.bookingId, bookings.id))
            .innerJoin(savedCarts, eq(bookings.cartId, savedCarts.id))
            .leftJoin(customerProfiles, eq(savedCarts.customerId, customerProfiles.id))
            .leftJoin(neonAuthUsers, sql`${customerProfiles.authUserId} = ${neonAuthUsers.id}::text`)
            .where(eq(onlineCheckIns.id, checkInId))
            .limit(1);

        if (!row) {
            console.warn(`[sendCheckInApproved] Check-in ${checkInId} not found.`);
            return { success: false, error: 'Check-in not found' };
        }

        const recipientEmail = String(row.user?.email ?? '').trim().toLowerCase();
        if (!recipientEmail) {
            console.warn(`[sendCheckInApproved] No email found for check-in ${checkInId}`);
            return { success: false, error: 'Recipient email not found' };
        }

        if (!process.env.RESEND_API_KEY) {
            console.warn(`[sendCheckInApproved] RESEND_API_KEY not configured.`);
            return { success: false, error: 'Email service not configured' };
        }

        const bookingNumber = row.booking.bookingNumber || row.booking.id;
        const recipientName = [row.customer?.firstName, row.customer?.lastName].filter(Boolean).join(' ') || undefined;

        const pickUpDate = row.cart.pickUpDate
            ? `${row.cart.pickUpDate}${row.cart.pickUpTime ? ` at ${row.cart.pickUpTime}` : ''}`
            : undefined;

        let pickUpLocation: string | undefined = undefined;
        if (row.cart.pickUpLocation) {
            try {
                const locations = await getReservationLocations();
                const matched = locations.find((l) => String(l.id) === String(row.cart.pickUpLocation));
                pickUpLocation = matched?.name || `Location #${row.cart.pickUpLocation}`;
            } catch {
                pickUpLocation = `Location #${row.cart.pickUpLocation}`;
            }
        }

        const baseUrl = getBaseUrl();
        const bookingUrl = `${baseUrl}/account/booking/${row.booking.id}`;

        const userLocale = 'en';
        const translations = getCheckinApprovedTranslations(userLocale);
        const subject = translations.subject.includes('{booking_number}')
            ? translations.subject.replace('{booking_number}', bookingNumber)
            : `${translations.subject} - Booking ${bookingNumber}`;

        const resend = new Resend(process.env.RESEND_API_KEY);
        const fromEmail =
            process.env.RESEND_FROM_EMAIL ||
            'Rental Cars Sri Lanka <reservations@rentalcarsrilanka.com>';

        const emailResult = await resend.emails.send({
            from: fromEmail,
            to: recipientEmail,
            subject,
            react: React.createElement(CheckinApproved, {
                bookingNumber,
                recipientName,
                pickUpDate,
                pickUpLocation,
                bookingUrl,
                locale: userLocale,
            }),
        });

        console.log(`[sendCheckInApproved] Sent check-in approved email for check-in ${checkInId}:`, emailResult);
        return { success: true, emailId: emailResult.data?.id };
    } catch (error) {
        console.error(`[sendCheckInApproved] Failed to send email for check-in ${checkInId}:`, error);
        return { success: false, error: 'Failed to send check-in approved email' };
    }
}

export async function updateCheckInDocumentStatus({
    documentId,
    status,
    rejectedReason,
}: {
    documentId: string;
    status: 'approved' | 'rejected' | 'pending';
    rejectedReason?: string | null;
}) {
    const check = await checkAdmin();
    if (check.status !== 'admin') {
        return { success: false, error: 'Unauthorized: Admin privileges required.' };
    }

    try {
        await db
            .update(onlineCheckInDocuments)
            .set({
                status,
                rejectedReason: status === 'rejected' ? (rejectedReason || 'Document rejected by administrator') : null,
                approvedAt: status === 'approved' ? new Date() : null,
                rejectedAt: status === 'rejected' ? new Date() : null,
                updatedAt: new Date(),
            })
            .where(eq(onlineCheckInDocuments.id, documentId));

        if (status === 'rejected') {
            await sendDocumentRejection(documentId);
        }

        revalidatePath('/[locale]/admin', 'layout');
        return { success: true };
    } catch (error) {
        console.error('Failed to update document status:', error);
        return { success: false, error: 'Database error: Unable to update document status.' };
    }
}

export async function updateOnlineCheckInStatus({
    checkInId,
    status,
}: {
    checkInId: string;
    status: 'approved' | 'rejected' | 'pending';
}) {
    const check = await checkAdmin();
    if (check.status !== 'admin') {
        return { success: false, error: 'Unauthorized: Admin privileges required.' };
    }

    try {
        await db
            .update(onlineCheckIns)
            .set({
                status,
            })
            .where(eq(onlineCheckIns.id, checkInId));

        // If check-in is approved, also approve any pending documents
        if (status === 'approved') {
            await db
                .update(onlineCheckInDocuments)
                .set({
                    status: 'approved',
                    approvedAt: new Date(),
                    rejectedReason: null,
                    updatedAt: new Date(),
                })
                .where(eq(onlineCheckInDocuments.onlineCheckInId, checkInId));

            await sendCheckInApproved(checkInId);
        } else if (status === 'rejected') {
            await sendCheckInRejection(checkInId);
        }

        revalidatePath('/[locale]/admin', 'layout');
        return { success: true };
    } catch (error) {
        console.error('Failed to update check-in status:', error);
        return { success: false, error: 'Database error: Unable to update check-in status.' };
    }
}

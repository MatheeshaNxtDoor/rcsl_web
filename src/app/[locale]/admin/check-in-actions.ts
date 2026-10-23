'use server';

import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { db } from '@/db';
import { onlineCheckIns, onlineCheckInDocuments } from '@/db/schema';
import { checkAdmin } from '@/lib/auth/admin';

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
        }

        revalidatePath('/[locale]/admin', 'layout');
        return { success: true };
    } catch (error) {
        console.error('Failed to update check-in status:', error);
        return { success: false, error: 'Database error: Unable to update check-in status.' };
    }
}

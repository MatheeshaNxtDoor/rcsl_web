'use server';

import { eq, inArray } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { db } from '@/db';
import {
    bookings,
    cartAdditionalCharges,
    contactSubmissions,
    quotationRequests,
    savedCarts,
    workWithUsSubmissions,
} from '@/db/schema';
import { checkAdmin } from '@/lib/auth/admin';

export async function deleteContactSubmission(id: string) {
    const check = await checkAdmin();
    if (check.status !== 'admin') {
        return { success: false, error: 'Unauthorized: Admin privileges required.' };
    }

    try {
        await db.delete(contactSubmissions).where(eq(contactSubmissions.id, id));
        revalidatePath('/[locale]/admin', 'layout');
        return { success: true };
    } catch (error) {
        console.error('Failed to delete contact submission:', error);
        return { success: false, error: 'Database error: Unable to delete submission.' };
    }
}

export async function deleteWorkWithUsSubmission(id: string) {
    const check = await checkAdmin();
    if (check.status !== 'admin') {
        return { success: false, error: 'Unauthorized: Admin privileges required.' };
    }

    try {
        await db.delete(workWithUsSubmissions).where(eq(workWithUsSubmissions.id, id));
        revalidatePath('/[locale]/admin', 'layout');
        return { success: true };
    } catch (error) {
        console.error('Failed to delete work with us submission:', error);
        return { success: false, error: 'Database error: Unable to delete submission.' };
    }
}

export async function deleteQuotationRequest(id: string) {
    const check = await checkAdmin();
    if (check.status !== 'admin') {
        return { success: false, error: 'Unauthorized: Admin privileges required.' };
    }

    try {
        await db.delete(quotationRequests).where(eq(quotationRequests.id, id));
        revalidatePath('/[locale]/admin', 'layout');
        return { success: true };
    } catch (error) {
        console.error('Failed to delete quotation request:', error);
        return { success: false, error: 'Database error: Unable to delete quotation request.' };
    }
}

export async function deleteSavedCart(id: string) {
    const check = await checkAdmin();
    if (check.status !== 'admin') {
        return { success: false, error: 'Unauthorized: Admin privileges required.' };
    }

    try {
        // Ensure cart is not assigned to a booking
        const existingBooking = await db
            .select({ id: bookings.id })
            .from(bookings)
            .where(eq(bookings.cartId, id))
            .limit(1);

        if (existingBooking.length > 0) {
            return { success: false, error: 'Cannot delete a cart assigned to an existing booking.' };
        }

        // Delete associated charges first to satisfy foreign key constraints
        await db.delete(cartAdditionalCharges).where(eq(cartAdditionalCharges.cartId, id));
        // Delete cart
        await db.delete(savedCarts).where(eq(savedCarts.id, id));

        revalidatePath('/[locale]/admin', 'layout');
        return { success: true };
    } catch (error) {
        console.error('Failed to delete saved cart:', error);
        return { success: false, error: 'Database error: Unable to delete cart.' };
    }
}

export async function deleteMultipleSavedCarts(ids: string[]) {
    const check = await checkAdmin();
    if (check.status !== 'admin') {
        return { success: false, error: 'Unauthorized: Admin privileges required.' };
    }

    if (!ids || ids.length === 0) {
        return { success: false, error: 'No carts selected for deletion.' };
    }

    try {
        // Filter out any carts that might have a booking record
        const bookedCarts = await db
            .select({ cartId: bookings.cartId })
            .from(bookings)
            .where(inArray(bookings.cartId, ids));

        const bookedCartIds = new Set(bookedCarts.map((b) => b.cartId));
        const safeIdsToDelete = ids.filter((id) => !bookedCartIds.has(id));

        if (safeIdsToDelete.length === 0) {
            return {
                success: false,
                error: 'None of the selected carts can be deleted because they are assigned to bookings.',
            };
        }

        // Delete associated charges first
        await db.delete(cartAdditionalCharges).where(inArray(cartAdditionalCharges.cartId, safeIdsToDelete));
        // Delete carts
        await db.delete(savedCarts).where(inArray(savedCarts.id, safeIdsToDelete));

        revalidatePath('/[locale]/admin', 'layout');
        return {
            success: true,
            deletedCount: safeIdsToDelete.length,
            skippedCount: ids.length - safeIdsToDelete.length,
        };
    } catch (error) {
        console.error('Failed to delete multiple saved carts:', error);
        return { success: false, error: 'Database error: Unable to delete selected carts.' };
    }
}

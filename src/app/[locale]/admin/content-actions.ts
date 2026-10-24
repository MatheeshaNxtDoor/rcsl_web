'use server';

import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { db } from '@/db';
import { blogs, faqs, offers, type LocalizedText } from '@/db/schema';
import { checkAdmin } from '@/lib/auth/admin';

// --- OFFERS ---

export type OfferFormData = {
    offerTitle: LocalizedText;
    offerDescription: LocalizedText;
    offerShortDescription?: LocalizedText;
    offerEyebrowTag: LocalizedText;
    offerValue?: string | null;
    bannerImage?: string | null;
    externalLink?: string | null;
    featured?: boolean;
    order: string;
    startDate?: string | null;
    endDate?: string | null;
};

export async function createOffer(data: OfferFormData) {
    const check = await checkAdmin();
    if (check.status !== 'admin') {
        return { success: false, error: 'Unauthorized: Admin privileges required.' };
    }

    try {
        await db.insert(offers).values({
            offerTitle: data.offerTitle,
            offerDescription: data.offerDescription,
            offerShortDescription: data.offerShortDescription || data.offerDescription,
            offerEyebrowTag: data.offerEyebrowTag,
            offerValue: data.offerValue?.trim() || null,
            bannerImage: data.bannerImage?.trim() || null,
            externalLink: data.externalLink?.trim() || null,
            featured: data.featured ?? false,
            order: data.order,
            startDate: data.startDate ? new Date(data.startDate) : new Date(),
            endDate: data.endDate ? new Date(data.endDate) : null,
        });

        revalidatePath('/[locale]/admin/offers', 'page');
        revalidatePath('/[locale]/admin', 'layout');
        return { success: true };
    } catch (error: any) {
        console.error('Failed to create offer:', error);
        if (error?.code === '23505') {
            return { success: false, error: 'An offer with this display order already exists. Please choose a different order number.' };
        }
        return { success: false, error: 'Database error: Unable to create offer.' };
    }
}

export async function updateOffer(id: string, data: OfferFormData) {
    const check = await checkAdmin();
    if (check.status !== 'admin') {
        return { success: false, error: 'Unauthorized: Admin privileges required.' };
    }

    try {
        await db
            .update(offers)
            .set({
                offerTitle: data.offerTitle,
                offerDescription: data.offerDescription,
                offerShortDescription: data.offerShortDescription || data.offerDescription,
                offerEyebrowTag: data.offerEyebrowTag,
                offerValue: data.offerValue?.trim() || null,
                bannerImage: data.bannerImage?.trim() || null,
                externalLink: data.externalLink?.trim() || null,
                featured: data.featured ?? false,
                order: data.order,
                startDate: data.startDate ? new Date(data.startDate) : new Date(),
                endDate: data.endDate ? new Date(data.endDate) : null,
            })
            .where(eq(offers.id, id));

        revalidatePath('/[locale]/admin/offers', 'page');
        revalidatePath('/[locale]/admin', 'layout');
        return { success: true };
    } catch (error: any) {
        console.error('Failed to update offer:', error);
        if (error?.code === '23505') {
            return { success: false, error: 'An offer with this display order already exists. Please choose a different order number.' };
        }
        return { success: false, error: 'Database error: Unable to update offer.' };
    }
}

export async function deleteOffer(id: string) {
    const check = await checkAdmin();
    if (check.status !== 'admin') {
        return { success: false, error: 'Unauthorized: Admin privileges required.' };
    }

    try {
        await db.delete(offers).where(eq(offers.id, id));
        revalidatePath('/[locale]/admin/offers', 'page');
        revalidatePath('/[locale]/admin', 'layout');
        return { success: true };
    } catch (error) {
        console.error('Failed to delete offer:', error);
        return { success: false, error: 'Database error: Unable to delete offer.' };
    }
}

// --- FAQS ---

export type FaqFormData = {
    faqTitle: LocalizedText;
    faqDescription: LocalizedText;
};

export async function createFaq(data: FaqFormData) {
    const check = await checkAdmin();
    if (check.status !== 'admin') {
        return { success: false, error: 'Unauthorized: Admin privileges required.' };
    }

    try {
        await db.insert(faqs).values({
            faqTitle: data.faqTitle,
            faqDescription: data.faqDescription,
        });

        revalidatePath('/[locale]/admin/faqs', 'page');
        revalidatePath('/[locale]/admin', 'layout');
        return { success: true };
    } catch (error) {
        console.error('Failed to create FAQ:', error);
        return { success: false, error: 'Database error: Unable to create FAQ.' };
    }
}

export async function updateFaq(id: string, data: FaqFormData) {
    const check = await checkAdmin();
    if (check.status !== 'admin') {
        return { success: false, error: 'Unauthorized: Admin privileges required.' };
    }

    try {
        await db
            .update(faqs)
            .set({
                faqTitle: data.faqTitle,
                faqDescription: data.faqDescription,
            })
            .where(eq(faqs.id, id));

        revalidatePath('/[locale]/admin/faqs', 'page');
        revalidatePath('/[locale]/admin', 'layout');
        return { success: true };
    } catch (error) {
        console.error('Failed to update FAQ:', error);
        return { success: false, error: 'Database error: Unable to update FAQ.' };
    }
}

export async function deleteFaq(id: string) {
    const check = await checkAdmin();
    if (check.status !== 'admin') {
        return { success: false, error: 'Unauthorized: Admin privileges required.' };
    }

    try {
        await db.delete(faqs).where(eq(faqs.id, id));
        revalidatePath('/[locale]/admin/faqs', 'page');
        revalidatePath('/[locale]/admin', 'layout');
        return { success: true };
    } catch (error) {
        console.error('Failed to delete FAQ:', error);
        return { success: false, error: 'Database error: Unable to delete FAQ.' };
    }
}

// --- BLOGS ---

export type BlogFormData = {
    blogTitle: LocalizedText;
    blogDescription: LocalizedText;
    blogSlug: string;
    blogShortDescription: LocalizedText;
    category?: string | null;
    hidden?: boolean;
    scheduledFor?: string | null;
    bannerImage?: string | null;
    ctaLink?: string | null;
    ctaButtonText: LocalizedText;
};

export async function createBlog(data: BlogFormData) {
    const check = await checkAdmin();
    if (check.status !== 'admin') {
        return { success: false, error: 'Unauthorized: Admin privileges required.' };
    }

    try {
        await db.insert(blogs).values({
            blogTitle: data.blogTitle,
            blogDescription: data.blogDescription,
            blogSlug: data.blogSlug.trim(),
            blogShortDescription: data.blogShortDescription,
            category: data.category?.trim() || null,
            hidden: data.hidden ?? false,
            scheduledFor: data.scheduledFor ? new Date(data.scheduledFor) : null,
            bannerImage: data.bannerImage?.trim() || null,
            ctaLink: data.ctaLink?.trim() || null,
            ctaButtonText: data.ctaButtonText,
        });

        revalidatePath('/[locale]/admin/blogs', 'page');
        revalidatePath('/[locale]/admin', 'layout');
        return { success: true };
    } catch (error: any) {
        console.error('Failed to create blog:', error);
        if (error?.code === '23505') {
            return { success: false, error: 'A blog post with this slug already exists.' };
        }
        return { success: false, error: 'Database error: Unable to create blog post.' };
    }
}

export async function updateBlog(id: string, data: BlogFormData) {
    const check = await checkAdmin();
    if (check.status !== 'admin') {
        return { success: false, error: 'Unauthorized: Admin privileges required.' };
    }

    try {
        await db
            .update(blogs)
            .set({
                blogTitle: data.blogTitle,
                blogDescription: data.blogDescription,
                blogSlug: data.blogSlug.trim(),
                blogShortDescription: data.blogShortDescription,
                category: data.category?.trim() || null,
                hidden: data.hidden ?? false,
                scheduledFor: data.scheduledFor ? new Date(data.scheduledFor) : null,
                bannerImage: data.bannerImage?.trim() || null,
                ctaLink: data.ctaLink?.trim() || null,
                ctaButtonText: data.ctaButtonText,
                updatedAt: new Date(),
            })
            .where(eq(blogs.id, id));

        revalidatePath('/[locale]/admin/blogs', 'page');
        revalidatePath('/[locale]/admin', 'layout');
        return { success: true };
    } catch (error: any) {
        console.error('Failed to update blog:', error);
        if (error?.code === '23505') {
            return { success: false, error: 'A blog post with this slug already exists.' };
        }
        return { success: false, error: 'Database error: Unable to update blog post.' };
    }
}

export async function deleteBlog(id: string) {
    const check = await checkAdmin();
    if (check.status !== 'admin') {
        return { success: false, error: 'Unauthorized: Admin privileges required.' };
    }

    try {
        await db.delete(blogs).where(eq(blogs.id, id));
        revalidatePath('/[locale]/admin/blogs', 'page');
        revalidatePath('/[locale]/admin', 'layout');
        return { success: true };
    } catch (error) {
        console.error('Failed to delete blog:', error);
        return { success: false, error: 'Database error: Unable to delete blog post.' };
    }
}

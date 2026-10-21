import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { contactSubmissions } from "@/db/schema";
import ContactSubmissionsList from "@/components/sections/Admin/ContactSubmissionsList";

export const metadata: Metadata = {
    title: "Contact Form Submissions",
};

export default async function ContactSubmissionsPage() {
    const rawSubmissions = await db
        .select({
            id: contactSubmissions.id,
            fullName: contactSubmissions.fullName,
            email: contactSubmissions.email,
            bookingReference: contactSubmissions.bookingReference,
            subject: contactSubmissions.subject,
            message: contactSubmissions.message,
            createdAt: contactSubmissions.createdAt,
        })
        .from(contactSubmissions)
        .orderBy(desc(contactSubmissions.createdAt));

    return (
        <div className="flex flex-col gap-[1.875rem]">
            <div>
                <h1 className="text-[1.75rem] font-semibold text-[#1A1A1A]">
                    Contact Form Submissions
                </h1>
                <p className="text-[0.9375rem] text-[#7A7A7A]">
                    Review and respond to general inquiries and contact messages submitted through the website.
                </p>
            </div>

            <ContactSubmissionsList submissions={rawSubmissions} />
        </div>
    );
}

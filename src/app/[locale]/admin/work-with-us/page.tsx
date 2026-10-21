import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { workWithUsSubmissions } from "@/db/schema";
import WorkWithUsSubmissionsList from "@/components/sections/Admin/WorkWithUsSubmissionsList";

export const metadata: Metadata = {
    title: "Work With Us Submissions",
};

export default async function WorkWithUsSubmissionsPage() {
    const rawSubmissions = await db
        .select({
            id: workWithUsSubmissions.id,
            fullName: workWithUsSubmissions.fullName,
            email: workWithUsSubmissions.email,
            phone: workWithUsSubmissions.phone,
            companyType: workWithUsSubmissions.companyType,
            companyName: workWithUsSubmissions.companyName,
            website: workWithUsSubmissions.website,
            message: workWithUsSubmissions.message,
            createdAt: workWithUsSubmissions.createdAt,
        })
        .from(workWithUsSubmissions)
        .orderBy(desc(workWithUsSubmissions.createdAt));

    return (
        <div className="flex flex-col gap-[1.875rem]">
            <div>
                <h1 className="text-[1.75rem] font-semibold text-[#1A1A1A]">
                    Work With Us Submissions
                </h1>
                <p className="text-[0.9375rem] text-[#7A7A7A]">
                    Manage business partnership inquiries, supplier proposals, and career submissions.
                </p>
            </div>

            <WorkWithUsSubmissionsList submissions={rawSubmissions} />
        </div>
    );
}

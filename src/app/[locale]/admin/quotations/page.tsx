import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { quotationRequests } from "@/db/schema";
import QuotationRequestsList from "@/components/sections/Admin/QuotationRequestsList";

export const metadata: Metadata = {
    title: "Quotation Requests",
};

export default async function QuotationRequestsPage() {
    const rawSubmissions = await db
        .select({
            id: quotationRequests.id,
            fullName: quotationRequests.fullName,
            email: quotationRequests.email,
            companyName: quotationRequests.companyName,
            position: quotationRequests.position,
            phone: quotationRequests.phone,
            message: quotationRequests.message,
            averageNumOfRents: quotationRequests.averageNumOfRents,
            averageRentDuration: quotationRequests.averageRentDuration,
            whatTypeOfVehicles: quotationRequests.whatTypeOfVehicles,
            employees: quotationRequests.employees,
            rentalType: quotationRequests.rentalType,
            createdAt: quotationRequests.createdAt,
        })
        .from(quotationRequests)
        .orderBy(desc(quotationRequests.createdAt));

    return (
        <div className="flex flex-col gap-[1.875rem]">
            <div>
                <h1 className="text-[1.75rem] font-semibold text-[#1A1A1A]">
                    Quotation Requests
                </h1>
                <p className="text-[0.9375rem] text-[#7A7A7A]">
                    Review customized fleet rental requests and corporate quotation inquiries.
                </p>
            </div>

            <QuotationRequestsList submissions={rawSubmissions} />
        </div>
    );
}

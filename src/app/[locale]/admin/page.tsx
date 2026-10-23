import type { Metadata } from "next";
import Link from "next/link";
import { count, desc, eq } from "drizzle-orm";
import {
    Briefcase,
    CalendarCheck,
    ClipboardCheck,
    FileText,
    Inbox,
    Users,
} from "lucide-react";
import { db } from "@/db";
import {
    bookings,
    contactSubmissions,
    customerProfiles,
    onlineCheckIns,
    quotationRequests,
    savedCarts,
    workWithUsSubmissions,
} from "@/db/schema";

export const metadata: Metadata = {
    title: "Dashboard",
};

const statusBadgeStyles = new Map<string, string>([
    ["confirmed", "bg-green-100 text-green-700"],
    ["cancelled", "bg-red-100 text-red-700"],
    ["pending", "bg-amber-100 text-amber-700"],
    ["approved", "bg-green-100 text-green-700"],
    ["rejected", "bg-red-100 text-red-700"],
]);

function StatusBadge({ status }: { status: string }) {
    return (
        <span
            className={`rounded-full px-[0.625rem] py-[0.1875rem] text-[0.6875rem] font-semibold capitalize ${
                statusBadgeStyles.get(status) ?? "bg-gray-100 text-gray-600"
            }`}
        >
            {status}
        </span>
    );
}

function formatDate(date: Date) {
    return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

export default async function AdminDashboardPage({
    params,
}: {
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;

    const [
        confirmedBookings,
        pendingCheckIns,
        customers,
        contactMessages,
        workWithUsCount,
        quotationsCount,
        recentBookings,
        recentCheckIns,
    ] = await Promise.all([
        db
            .select({ value: count() })
            .from(bookings)
            .where(eq(bookings.status, "confirmed")),
        db
            .select({ value: count() })
            .from(onlineCheckIns)
            .where(eq(onlineCheckIns.status, "pending")),
        db.select({ value: count() }).from(customerProfiles),
        db.select({ value: count() }).from(contactSubmissions),
        db.select({ value: count() }).from(workWithUsSubmissions),
        db.select({ value: count() }).from(quotationRequests),
        db
            .select({ booking: bookings, cart: savedCarts })
            .from(bookings)
            .innerJoin(savedCarts, eq(bookings.cartId, savedCarts.id))
            .orderBy(desc(bookings.createdAt))
            .limit(5),
        db
            .select({
                id: onlineCheckIns.id,
                status: onlineCheckIns.status,
                createdAt: onlineCheckIns.createdAt,
            })
            .from(onlineCheckIns)
            .orderBy(desc(onlineCheckIns.createdAt))
            .limit(5),
    ]);

    const stats = [
        {
            label: "Pending Check-ins",
            value: pendingCheckIns[0]?.value ?? 0,
            icon: ClipboardCheck,
            href: `/${locale}/admin/check-ins`,
        },
        {
            label: "Contact Submissions",
            value: contactMessages[0]?.value ?? 0,
            icon: Inbox,
            href: `/${locale}/admin/contacts`,
        },
        {
            label: "Work With Us",
            value: workWithUsCount[0]?.value ?? 0,
            icon: Briefcase,
            href: `/${locale}/admin/work-with-us`,
        },
        {
            label: "Quotation Requests",
            value: quotationsCount[0]?.value ?? 0,
            icon: FileText,
            href: `/${locale}/admin/quotations`,
        },
        {
            label: "Confirmed bookings",
            value: confirmedBookings[0]?.value ?? 0,
            icon: CalendarCheck,
        },
    ];

    return (
        <div className="flex flex-col gap-[1.875rem]">
            <div>
                <h1 className="text-[1.75rem] font-semibold text-[#1A1A1A]">
                    Dashboard
                </h1>
                <p className="text-[0.9375rem] text-[#7A7A7A]">
                    Overview of inquiries, submissions, reservations and check-ins.
                </p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-[1.25rem] xl:grid-cols-5">
                {stats.map(({ label, value, icon: Icon, href }) => {
                    const content = (
                        <div className="flex items-center gap-[1rem] rounded-[0.75rem] border border-[#E6E1E8] bg-white p-[1.25rem] transition-all hover:border-[#601B59] hover:shadow-sm">
                            <span className="flex h-[2.75rem] w-[2.75rem] shrink-0 items-center justify-center rounded-[0.625rem] bg-[#F4EFF5] text-[#601B59]">
                                <Icon size={20} />
                            </span>
                            <span>
                                <span className="block text-[1.375rem] font-semibold text-[#1A1A1A]">
                                    {value}
                                </span>
                                <span className="block text-[0.8125rem] text-[#7A7A7A]">
                                    {label}
                                </span>
                            </span>
                        </div>
                    );

                    return href ? (
                        <Link key={label} href={href} className="block">
                            {content}
                        </Link>
                    ) : (
                        <div key={label}>{content}</div>
                    );
                })}
            </div>

            {/* Recent activity */}
            <div className="grid grid-cols-1 gap-[1.25rem] xl:grid-cols-2">
                {/* Recent bookings */}
                <section className="rounded-[0.75rem] border border-[#E6E1E8] bg-white">
                    <header className="flex items-center justify-between border-b border-[#E6E1E8] px-[1.25rem] py-[0.9375rem]">
                        <h2 className="text-[1rem] font-semibold text-[#1A1A1A]">
                            Recent bookings
                        </h2>
                    </header>
                    {recentBookings.length === 0 ? (
                        <p className="px-[1.25rem] py-[1.875rem] text-center text-[0.875rem] text-[#9A9A9A]">
                            No bookings yet.
                        </p>
                    ) : (
                        <ul className="divide-y divide-[#F0EDF1]">
                            {recentBookings.map(({ booking, cart }) => (
                                <li
                                    key={booking.id}
                                    className="flex items-center justify-between gap-[1rem] px-[1.25rem] py-[0.875rem]"
                                >
                                    <div className="min-w-0">
                                        <p className="truncate text-[0.875rem] font-medium text-[#1A1A1A]">
                                            {booking.bookingNumber ?? "Unassigned"}
                                        </p>
                                        <p className="text-[0.75rem] text-[#9A9A9A]">
                                            Pick-up {cart.pickUpDate} · created{" "}
                                            {formatDate(booking.createdAt)}
                                        </p>
                                    </div>
                                    <StatusBadge
                                        status={booking.status ?? "draft"}
                                    />
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                {/* Recent online check-ins */}
                <section className="rounded-[0.75rem] border border-[#E6E1E8] bg-white">
                    <header className="flex items-center justify-between border-b border-[#E6E1E8] px-[1.25rem] py-[0.9375rem]">
                        <h2 className="text-[1rem] font-semibold text-[#1A1A1A]">
                            Recent online check-ins
                        </h2>
                        <Link
                            href={`/${locale}/admin/check-ins`}
                            className="text-xs font-semibold text-[#601B59] hover:underline"
                        >
                            View all
                        </Link>
                    </header>
                    {recentCheckIns.length === 0 ? (
                        <p className="px-[1.25rem] py-[1.875rem] text-center text-[0.875rem] text-[#9A9A9A]">
                            No check-ins yet.
                        </p>
                    ) : (
                        <ul className="divide-y divide-[#F0EDF1]">
                            {recentCheckIns.map((checkIn) => (
                                <li
                                    key={checkIn.id}
                                    className="flex items-center justify-between gap-[1rem] px-[1.25rem] py-[0.875rem]"
                                >
                                    <div className="min-w-0">
                                        <p className="truncate text-[0.875rem] font-medium text-[#1A1A1A]">
                                            Check-in
                                        </p>
                                        <p className="text-[0.75rem] text-[#9A9A9A]">
                                            {formatDate(checkIn.createdAt)}
                                        </p>
                                    </div>
                                    <StatusBadge status={checkIn.status} />
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </div>
    );
}

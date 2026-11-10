'use client';

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import {
    BookOpen,
    Briefcase,
    ClipboardCheck,
    Download,
    ExternalLink,
    FileText,
    HelpCircle,
    Inbox,
    LayoutDashboard,
    LogOut,
    ShoppingCart,
    Tag,
} from "lucide-react";
import { authClient } from "@/lib/auth/client";
import ImportBookingModal from "@/components/sections/Admin/ImportBookingModal";

type AdminSidebarProps = {
    name: string;
    email: string;
    image?: string | null;
};

const upcomingSections: { label: string; icon: typeof ClipboardCheck }[] = [];

export default function AdminSidebar({ name, email, image }: AdminSidebarProps) {
    const locale = useLocale();
    const pathname = usePathname();
    const router = useRouter();

    const [signingOut, setSigningOut] = useState(false);
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);

    const siteHref = `/${locale}`;
    const dashboardHref = `/${locale}/admin`;
    const isDashboardActive = pathname === dashboardHref || pathname === `${dashboardHref}/`;

    const manageLinks = [
        {
            label: "Check-ins",
            href: `/${locale}/admin/check-ins`,
            icon: ClipboardCheck,
        },
        {
            label: "Carts",
            href: `/${locale}/admin/carts`,
            icon: ShoppingCart,
        },
    ];

    const contentLinks = [
        {
            label: "Offers",
            href: `/${locale}/admin/offers`,
            icon: Tag,
        },
        {
            label: "Blogs",
            href: `/${locale}/admin/blogs`,
            icon: BookOpen,
        },
        {
            label: "FAQs",
            href: `/${locale}/admin/faqs`,
            icon: HelpCircle,
        },
    ];

    const submissionLinks = [
        {
            label: "Contact Submissions",
            href: `/${locale}/admin/contacts`,
            icon: Inbox,
        },
        {
            label: "Work With Us",
            href: `/${locale}/admin/work-with-us`,
            icon: Briefcase,
        },
        {
            label: "Quotations",
            href: `/${locale}/admin/quotations`,
            icon: FileText,
        },
    ];

    async function handleSignOut() {
        setSigningOut(true);
        try {
            await authClient.signOut();
        } finally {
            router.push(siteHref);
            router.refresh();
        }
    }

    return (
        <aside className="flex w-[16.25rem] shrink-0 flex-col border-r border-[#D9D9D9] bg-white">
            {/* Brand */}
            <div className="flex items-center gap-[0.625rem] px-[1.5625rem] py-[1.5625rem]">
                <Image
                    src="/images/common/logo-dark-rcsl.png"
                    alt="Rental Cars Sri Lanka Logo"
                    width={91}
                    height={63}
                    className="w-[4.375rem] h-auto object-contain"
                    priority
                />
                <span className="rounded-[0.3125rem] bg-[#601B59] px-[0.5rem] py-[0.1875rem] text-[0.75rem] font-semibold tracking-wide text-white">
                    ADMIN
                </span>
            </div>

            {/* Navigation */}
            <nav className="flex flex-1 flex-col gap-[0.3125rem] px-[0.9375rem]">
                <Link
                    href={dashboardHref}
                    className={`flex items-center gap-[0.75rem] rounded-[0.5rem] px-[0.9375rem] py-[0.625rem] text-[0.9375rem] font-medium transition-colors ${
                        isDashboardActive
                            ? "bg-[#601B59] text-white"
                            : "text-[#4D4D4D] hover:bg-[#F4EFF5]"
                    }`}
                >
                    <LayoutDashboard size={1.125 * 16} />
                    Dashboard
                </Link>

                <p className="px-[0.9375rem] pb-[0.3125rem] pt-[1.25rem] text-[0.6875rem] font-semibold uppercase tracking-wider text-[#9A9A9A]">
                    Manage
                </p>

                {manageLinks.map(({ label, href, icon: Icon }) => {
                    const isActive = pathname === href || pathname?.startsWith(`${href}/`);
                    return (
                        <Link
                            key={label}
                            href={href}
                            className={`flex items-center gap-[0.75rem] rounded-[0.5rem] px-[0.9375rem] py-[0.625rem] text-[0.9375rem] font-medium transition-colors ${
                                isActive
                                    ? "bg-[#601B59] text-white"
                                    : "text-[#4D4D4D] hover:bg-[#F4EFF5]"
                            }`}
                        >
                            <Icon size={1.125 * 16} />
                            {label}
                        </Link>
                    );
                })}

                <button
                    type="button"
                    onClick={() => setIsImportModalOpen(true)}
                    className="flex w-full items-center gap-[0.75rem] rounded-[0.5rem] px-[0.9375rem] py-[0.625rem] text-[0.9375rem] font-medium text-[#4D4D4D] transition-colors hover:bg-[#F4EFF5] hover:text-[#601B59] cursor-pointer text-left"
                >
                    <Download size={1.125 * 16} />
                    Import Booking
                </button>

                {upcomingSections.map(({ label, icon: Icon }) => (
                    <span
                        key={label}
                        aria-disabled="true"
                        className="flex cursor-not-allowed items-center gap-[0.75rem] rounded-[0.5rem] px-[0.9375rem] py-[0.625rem] text-[0.9375rem] text-[#B3B3B3]"
                        title="Coming soon"
                    >
                        <Icon size={1.125 * 16} />
                        {label}
                        <span className="ml-auto rounded-full bg-[#F0F0F0] px-[0.4375rem] py-[0.0625rem] text-[0.625rem] font-semibold text-[#9A9A9A]">
                            Soon
                        </span>
                    </span>
                ))}

                <p className="px-[0.9375rem] pb-[0.3125rem] pt-[1.25rem] text-[0.6875rem] font-semibold uppercase tracking-wider text-[#9A9A9A]">
                    Content
                </p>

                {contentLinks.map(({ label, href, icon: Icon }) => {
                    const isActive = pathname === href || pathname?.startsWith(`${href}/`);
                    return (
                        <Link
                            key={label}
                            href={href}
                            className={`flex items-center gap-[0.75rem] rounded-[0.5rem] px-[0.9375rem] py-[0.625rem] text-[0.9375rem] font-medium transition-colors ${
                                isActive
                                    ? "bg-[#601B59] text-white"
                                    : "text-[#4D4D4D] hover:bg-[#F4EFF5]"
                            }`}
                        >
                            <Icon size={1.125 * 16} />
                            {label}
                        </Link>
                    );
                })}

                <p className="px-[0.9375rem] pb-[0.3125rem] pt-[1.25rem] text-[0.6875rem] font-semibold uppercase tracking-wider text-[#9A9A9A]">
                    Submissions
                </p>

                {submissionLinks.map(({ label, href, icon: Icon }) => {
                    const isActive = pathname === href || pathname?.startsWith(`${href}/`);
                    return (
                        <Link
                            key={label}
                            href={href}
                            className={`flex items-center gap-[0.75rem] rounded-[0.5rem] px-[0.9375rem] py-[0.625rem] text-[0.9375rem] font-medium transition-colors ${
                                isActive
                                    ? "bg-[#601B59] text-white"
                                    : "text-[#4D4D4D] hover:bg-[#F4EFF5]"
                            }`}
                        >
                            <Icon size={1.125 * 16} />
                            {label}
                        </Link>
                    );
                })}
            </nav>

            {/* Footer */}
            <div className="flex flex-col gap-[0.9375rem] border-t border-[#D9D9D9] px-[0.9375rem] py-[1.25rem]">
                <Link
                    href={siteHref}
                    className="flex items-center gap-[0.75rem] rounded-[0.5rem] px-[0.9375rem] py-[0.625rem] text-[0.875rem] text-[#4D4D4D] transition-colors hover:bg-[#F4EFF5]"
                >
                    <ExternalLink size={16} />
                    View website
                </Link>

                <div className="flex items-center gap-[0.75rem] rounded-[0.5rem] bg-[#F7F5F8] px-[0.9375rem] py-[0.75rem]">
                    {image ? (
                        <Image
                            src={image}
                            alt={name}
                            width={36}
                            height={36}
                            className="h-[2.25rem] w-[2.25rem] rounded-full object-cover"
                        />
                    ) : (
                        <span className="flex h-[2.25rem] w-[2.25rem] items-center justify-center rounded-full bg-[#601B59] text-[0.875rem] font-semibold text-white">
                            {name.charAt(0).toUpperCase() || "A"}
                        </span>
                    )}
                    <span className="min-w-0 flex-1">
                        <span className="block truncate text-[0.8125rem] font-medium text-[#1A1A1A]">
                            {name}
                        </span>
                        <span className="block truncate text-[0.75rem] text-[#9A9A9A]">
                            {email}
                        </span>
                    </span>
                    <button
                        type="button"
                        onClick={handleSignOut}
                        disabled={signingOut}
                        title="Sign out"
                        className="flex h-[2.25rem] w-[2.25rem] items-center justify-center rounded-[0.5rem] text-[#9A9A9A] transition-colors hover:bg-[#EBE3ED] hover:text-[#601B59] disabled:opacity-50"
                    >
                        <LogOut size={16} />
                    </button>
                </div>
            </div>

            {/* Import Booking Modal */}
            <ImportBookingModal
                isOpen={isImportModalOpen}
                onClose={() => setIsImportModalOpen(false)}
            />
        </aside>
    );
}

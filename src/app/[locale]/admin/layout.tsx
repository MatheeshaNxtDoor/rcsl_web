import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { checkAdmin } from "@/lib/auth/admin";
import AdminSidebar from "@/components/sections/Admin/AdminSidebar";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
    title: {
        default: "RCSL Admin",
        template: "%s | RCSL Admin",
    },
    robots: {
        index: false,
        follow: false,
        nocache: true,
    },
};

export default async function AdminLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;

    const check = await checkAdmin();

    if (check.status === "anonymous") redirect(`/${locale}/auth`);
    if (check.status !== "admin") notFound();

    return (
        <div className="flex min-h-screen w-full">
            <AdminSidebar
                name={check.user.name}
                email={check.user.email}
                image={check.user.image ?? null}
            />
            <main className="min-w-0 flex-1 px-[2.5rem] py-[2.1875rem]">
                {children}
            </main>
        </div>
    );
}

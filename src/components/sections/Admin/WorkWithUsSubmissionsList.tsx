'use client';

import { useState } from "react";
import {
    Briefcase,
    Building2,
    ExternalLink,
    Globe,
    Loader2,
    Mail,
    Phone,
    Search,
    Trash2,
    User,
    X,
} from "lucide-react";
import { deleteWorkWithUsSubmission } from "@/app/[locale]/admin/actions";

export type WorkWithUsSubmissionItem = {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
    companyType: string;
    companyName: string | null;
    website: string | null;
    message: string;
    createdAt: Date;
};

function formatDate(date: Date) {
    return new Date(date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

export default function WorkWithUsSubmissionsList({
    submissions,
}: {
    submissions: WorkWithUsSubmissionItem[];
}) {
    const [items, setItems] = useState<WorkWithUsSubmissionItem[]>(submissions);
    const [search, setSearch] = useState("");
    const [selectedItem, setSelectedItem] = useState<WorkWithUsSubmissionItem | null>(null);
    const [itemToDelete, setItemToDelete] = useState<WorkWithUsSubmissionItem | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState<string | null>(null);

    const filtered = items.filter((item) => {
        const query = search.toLowerCase();
        return (
            item.fullName.toLowerCase().includes(query) ||
            item.email.toLowerCase().includes(query) ||
            (item.phone && item.phone.toLowerCase().includes(query)) ||
            (item.companyName && item.companyName.toLowerCase().includes(query)) ||
            (item.companyType && item.companyType.toLowerCase().includes(query)) ||
            (item.website && item.website.toLowerCase().includes(query)) ||
            item.message.toLowerCase().includes(query)
        );
    });

    async function handleConfirmDelete() {
        if (!itemToDelete) return;
        setIsDeleting(true);
        setDeleteError(null);

        try {
            const res = await deleteWorkWithUsSubmission(itemToDelete.id);
            if (res.success) {
                setItems((prev) => prev.filter((it) => it.id !== itemToDelete.id));
                if (selectedItem?.id === itemToDelete.id) {
                    setSelectedItem(null);
                }
                setItemToDelete(null);
            } else {
                setDeleteError(res.error || "Failed to delete submission.");
            }
        } catch (err) {
            setDeleteError("An unexpected error occurred while deleting.");
        } finally {
            setIsDeleting(false);
        }
    }

    return (
        <div className="flex flex-col gap-[1.25rem]">
            {/* Search toolbar */}
            <div className="flex items-center justify-between gap-[1rem] rounded-[0.75rem] border border-[#E6E1E8] bg-white p-[1rem]">
                <div className="relative flex-1 max-w-[24rem]">
                    <Search
                        size={18}
                        className="absolute left-[0.875rem] top-1/2 -translate-y-1/2 text-[#9A9A9A]"
                    />
                    <input
                        type="text"
                        placeholder="Search by name, company, email, phone..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full rounded-[0.5rem] border border-[#E6E1E8] bg-[#FDFCFD] py-[0.5625rem] pl-[2.5rem] pr-[1rem] text-[0.875rem] text-[#1A1A1A] outline-none transition-colors focus:border-[#601B59] focus:bg-white"
                    />
                </div>
                <span className="text-[0.8125rem] text-[#7A7A7A]">
                    Showing <strong className="font-semibold text-[#1A1A1A]">{filtered.length}</strong> of {items.length} submissions
                </span>
            </div>

            {/* List */}
            {filtered.length === 0 ? (
                <div className="rounded-[0.75rem] border border-[#E6E1E8] bg-white p-[3rem] text-center">
                    <div className="mx-auto flex h-[3rem] w-[3rem] items-center justify-center rounded-full bg-[#F4EFF5] text-[#601B59]">
                        <Briefcase size={24} />
                    </div>
                    <h3 className="mt-[1rem] text-[1rem] font-semibold text-[#1A1A1A]">
                        No submissions found
                    </h3>
                    <p className="mt-[0.25rem] text-[0.875rem] text-[#7A7A7A]">
                        {search ? "Try adjusting your search terms." : "No partner or 'Work With Us' applications received yet."}
                    </p>
                </div>
            ) : (
                <div className="overflow-hidden rounded-[0.75rem] border border-[#E6E1E8] bg-white shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-[0.875rem]">
                            <thead className="border-b border-[#E6E1E8] bg-[#FAF8FB] text-[0.75rem] font-semibold uppercase tracking-wider text-[#7A7A7A]">
                                <tr>
                                    <th className="px-[1.25rem] py-[0.875rem]">Applicant</th>
                                    <th className="px-[1.25rem] py-[0.875rem]">Company & Type</th>
                                    <th className="px-[1.25rem] py-[0.875rem]">Contact Info</th>
                                    <th className="px-[1.25rem] py-[0.875rem]">Proposal / Message</th>
                                    <th className="px-[1.25rem] py-[0.875rem]">Date</th>
                                    <th className="px-[1.25rem] py-[0.875rem] text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#F0EDF1]">
                                {filtered.map((item) => (
                                    <tr
                                        key={item.id}
                                        className="transition-colors hover:bg-[#FAF8FB] cursor-pointer"
                                        onClick={() => setSelectedItem(item)}
                                    >
                                        <td className="px-[1.25rem] py-[1rem] align-top">
                                            <p className="font-medium text-[#1A1A1A]">{item.fullName}</p>
                                            <p className="text-[0.75rem] text-[#7A7A7A]">{item.email}</p>
                                        </td>
                                        <td className="px-[1.25rem] py-[1rem] align-top">
                                            <p className="font-medium text-[#1A1A1A]">
                                                {item.companyName || "Individual / Not specified"}
                                            </p>
                                            <span className="mt-[0.25rem] inline-block rounded-full bg-[#F4EFF5] px-[0.5rem] py-[0.125rem] text-[0.6875rem] font-semibold text-[#601B59] capitalize">
                                                {item.companyType}
                                            </span>
                                        </td>
                                        <td className="px-[1.25rem] py-[1rem] align-top text-[0.8125rem]">
                                            <p className="text-[#1A1A1A]">{item.phone || "—"}</p>
                                            {item.website && (
                                                <a
                                                    href={item.website.startsWith('http') ? item.website : `https://${item.website}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="inline-flex items-center gap-[0.25rem] text-[0.75rem] text-[#601B59] hover:underline"
                                                >
                                                    <Globe size={11} />
                                                    Website
                                                </a>
                                            )}
                                        </td>
                                        <td className="max-w-[20rem] px-[1.25rem] py-[1rem] align-top">
                                            <p className="line-clamp-2 text-[0.8125rem] text-[#7A7A7A]">
                                                {item.message}
                                            </p>
                                        </td>
                                        <td className="whitespace-nowrap px-[1.25rem] py-[1rem] align-top text-[0.8125rem] text-[#7A7A7A]">
                                            {formatDate(item.createdAt)}
                                        </td>
                                        <td className="px-[1.25rem] py-[1rem] text-right align-top">
                                            <div className="flex items-center justify-end gap-[0.5rem]">
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setSelectedItem(item);
                                                    }}
                                                    className="rounded-[0.375rem] border border-[#E6E1E8] px-[0.75rem] py-[0.3125rem] text-[0.75rem] font-medium text-[#601B59] transition-colors hover:bg-[#F4EFF5]"
                                                >
                                                    View
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setItemToDelete(item);
                                                    }}
                                                    title="Delete submission"
                                                    className="rounded-[0.375rem] border border-transparent p-[0.375rem] text-[#9A9A9A] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Detail Modal */}
            {selectedItem && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-[1.25rem] backdrop-blur-sm"
                    onClick={() => setSelectedItem(null)}
                >
                    <div
                        className="flex max-h-[90vh] w-full max-w-[40rem] flex-col overflow-hidden rounded-[1rem] bg-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <header className="flex items-center justify-between border-b border-[#E6E1E8] px-[1.5rem] py-[1.125rem]">
                            <div>
                                <h3 className="text-[1.125rem] font-semibold text-[#1A1A1A]">
                                    Work With Us Application
                                </h3>
                                <p className="text-[0.75rem] text-[#7A7A7A]">
                                    Submitted on {formatDate(selectedItem.createdAt)}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedItem(null)}
                                className="rounded-[0.5rem] p-[0.375rem] text-[#7A7A7A] transition-colors hover:bg-[#F4EFF5] hover:text-[#1A1A1A]"
                            >
                                <X size={20} />
                            </button>
                        </header>

                        <div className="flex-1 overflow-y-auto p-[1.5rem] space-y-[1.25rem]">
                            <div className="grid grid-cols-2 gap-[1rem] rounded-[0.75rem] bg-[#FAF8FB] p-[1.25rem]">
                                <div>
                                    <span className="flex items-center gap-[0.25rem] text-[0.6875rem] uppercase tracking-wider text-[#7A7A7A]">
                                        <User size={12} /> Contact Person
                                    </span>
                                    <p className="mt-[0.25rem] font-semibold text-[#1A1A1A]">{selectedItem.fullName}</p>
                                </div>
                                <div>
                                    <span className="flex items-center gap-[0.25rem] text-[0.6875rem] uppercase tracking-wider text-[#7A7A7A]">
                                        <Mail size={12} /> Email
                                    </span>
                                    <p className="mt-[0.25rem]">
                                        <a
                                            href={`mailto:${selectedItem.email}`}
                                            className="inline-flex items-center gap-[0.25rem] font-medium text-[#601B59] hover:underline"
                                        >
                                            {selectedItem.email}
                                            <ExternalLink size={12} />
                                        </a>
                                    </p>
                                </div>
                                <div>
                                    <span className="flex items-center gap-[0.25rem] text-[0.6875rem] uppercase tracking-wider text-[#7A7A7A]">
                                        <Phone size={12} /> Phone
                                    </span>
                                    <p className="mt-[0.25rem] font-medium text-[#1A1A1A]">
                                        {selectedItem.phone ? (
                                            <a href={`tel:${selectedItem.phone}`} className="hover:underline">
                                                {selectedItem.phone}
                                            </a>
                                        ) : (
                                            "—"
                                        )}
                                    </p>
                                </div>
                                <div>
                                    <span className="flex items-center gap-[0.25rem] text-[0.6875rem] uppercase tracking-wider text-[#7A7A7A]">
                                        <Building2 size={12} /> Company Type
                                    </span>
                                    <p className="mt-[0.25rem]">
                                        <span className="rounded-full bg-[#F4EFF5] px-[0.625rem] py-[0.1875rem] text-[0.75rem] font-semibold text-[#601B59] capitalize">
                                            {selectedItem.companyType}
                                        </span>
                                    </p>
                                </div>
                                {selectedItem.companyName && (
                                    <div>
                                        <span className="text-[0.6875rem] uppercase tracking-wider text-[#7A7A7A]">Company Name</span>
                                        <p className="mt-[0.25rem] font-semibold text-[#1A1A1A]">{selectedItem.companyName}</p>
                                    </div>
                                )}
                                {selectedItem.website && (
                                    <div>
                                        <span className="flex items-center gap-[0.25rem] text-[0.6875rem] uppercase tracking-wider text-[#7A7A7A]">
                                            <Globe size={12} /> Website
                                        </span>
                                        <p className="mt-[0.25rem]">
                                            <a
                                                href={selectedItem.website.startsWith('http') ? selectedItem.website : `https://${selectedItem.website}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-[0.25rem] text-[0.875rem] font-medium text-[#601B59] hover:underline"
                                            >
                                                {selectedItem.website}
                                                <ExternalLink size={12} />
                                            </a>
                                        </p>
                                    </div>
                                )}
                            </div>

                            <div>
                                <span className="text-[0.75rem] font-semibold uppercase tracking-wider text-[#7A7A7A]">
                                    Proposal / Details
                                </span>
                                <div className="mt-[0.5rem] rounded-[0.75rem] border border-[#E6E1E8] bg-[#FCFBFC] p-[1rem] text-[0.875rem] leading-relaxed text-[#2A2A2A] whitespace-pre-wrap">
                                    {selectedItem.message}
                                </div>
                            </div>
                        </div>

                        <footer className="flex items-center justify-between border-t border-[#E6E1E8] bg-[#FAF8FB] px-[1.5rem] py-[1rem]">
                            <div className="flex items-center gap-[0.75rem]">
                                <a
                                    href={`mailto:${selectedItem.email}?subject=Partnership Inquiry - Rental Cars Sri Lanka`}
                                    className="inline-flex items-center gap-[0.5rem] rounded-[0.5rem] bg-[#601B59] px-[1rem] py-[0.5rem] text-[0.875rem] font-medium text-white transition-opacity hover:opacity-90"
                                >
                                    <Mail size={16} />
                                    Email Applicant
                                </a>
                                {selectedItem.phone && (
                                    <a
                                        href={`tel:${selectedItem.phone}`}
                                        className="inline-flex items-center gap-[0.5rem] rounded-[0.5rem] border border-[#601B59] px-[1rem] py-[0.5rem] text-[0.875rem] font-medium text-[#601B59] transition-colors hover:bg-[#F4EFF5]"
                                    >
                                        <Phone size={16} />
                                        Call
                                    </a>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setItemToDelete(selectedItem)}
                                    className="inline-flex items-center gap-[0.375rem] rounded-[0.5rem] border border-red-200 px-[0.875rem] py-[0.5rem] text-[0.875rem] font-medium text-red-600 transition-colors hover:bg-red-50"
                                >
                                    <Trash2 size={16} />
                                    Delete
                                </button>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedItem(null)}
                                className="rounded-[0.5rem] border border-[#E6E1E8] bg-white px-[1rem] py-[0.5rem] text-[0.875rem] font-medium text-[#4D4D4D] transition-colors hover:bg-[#F4EFF5]"
                            >
                                Close
                            </button>
                        </footer>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {itemToDelete && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-[1.25rem] backdrop-blur-sm"
                    onClick={() => {
                        if (!isDeleting) {
                            setItemToDelete(null);
                            setDeleteError(null);
                        }
                    }}
                >
                    <div
                        className="w-full max-w-[28rem] rounded-[1rem] bg-white p-[1.5rem] shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex h-[3rem] w-[3rem] items-center justify-center rounded-full bg-red-100 text-red-600">
                            <Trash2 size={24} />
                        </div>

                        <h3 className="mt-[1rem] text-[1.125rem] font-semibold text-[#1A1A1A]">
                            Delete Application?
                        </h3>
                        <p className="mt-[0.5rem] text-[0.875rem] leading-normal text-[#7A7A7A]">
                            Are you sure you want to permanently delete the application from{" "}
                            <strong className="text-[#1A1A1A]">{itemToDelete.fullName}</strong>
                            {itemToDelete.companyName ? ` (${itemToDelete.companyName})` : ""}? This action cannot be undone.
                        </p>

                        {deleteError && (
                            <div className="mt-[0.875rem] rounded-[0.5rem] bg-red-50 p-[0.75rem] text-[0.8125rem] text-red-700">
                                {deleteError}
                            </div>
                        )}

                        <div className="mt-[1.5rem] flex items-center justify-end gap-[0.75rem]">
                            <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => {
                                    setItemToDelete(null);
                                    setDeleteError(null);
                                }}
                                className="rounded-[0.5rem] border border-[#E6E1E8] bg-white px-[1rem] py-[0.5rem] text-[0.875rem] font-medium text-[#4D4D4D] transition-colors hover:bg-[#F4EFF5] disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={isDeleting}
                                onClick={handleConfirmDelete}
                                className="inline-flex items-center gap-[0.5rem] rounded-[0.5rem] bg-red-600 px-[1rem] py-[0.5rem] text-[0.875rem] font-medium text-white transition-opacity hover:bg-red-700 disabled:opacity-50"
                            >
                                {isDeleting ? (
                                    <>
                                        <Loader2 size={16} className="animate-spin" />
                                        Deleting...
                                    </>
                                ) : (
                                    "Delete Permanently"
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

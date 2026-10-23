'use client';

import { useState, useTransition } from "react";
import Image from "next/image";
import {
    AlertCircle,
    Calendar,
    Car,
    Check,
    CheckCircle2,
    Clock,
    ExternalLink,
    Eye,
    FileCheck2,
    FileText,
    HelpCircle,
    Loader2,
    Mail,
    Phone,
    RefreshCw,
    Search,
    ShieldAlert,
    ShieldCheck,
    User,
    X,
    XCircle,
} from "lucide-react";
import {
    updateCheckInDocumentStatus,
    updateOnlineCheckInStatus,
} from "@/app/[locale]/admin/check-in-actions";

export interface CheckInDocumentItem {
    id: string;
    documentType: string;
    hqId: string | null;
    publicLink: string | null;
    status: 'pending' | 'approved' | 'rejected' | string;
    rejectedReason: string | null;
    approvedAt: Date | string | null;
    rejectedAt: Date | string | null;
    createdAt: Date | string;
    updatedAt: Date | string;
}

export interface CheckInItem {
    id: string;
    status: 'pending' | 'approved' | 'rejected' | string;
    createdAt: Date | string;
    booking: {
        id: string;
        bookingNumber: string | null;
        status: string | null;
    };
    cart: {
        pickUpDate: string;
        pickUpTime: string;
        returnDate: string;
        returnTime: string;
        pickUpLocation: number;
        returnLocation: number;
    };
    customer: {
        id: string;
        firstName: string | null;
        lastName: string | null;
        email: string | null;
        phone: string | null;
    } | null;
    documents: CheckInDocumentItem[];
}

const DOCUMENT_TYPE_LABELS: Record<string, string> = {
    drivers_license_front: "Driver's License (Front)",
    drivers_license_back: "Driver's License (Back)",
    international_driving_permit: "International Driving Permit (IDP)",
    passport_copy: "Passport Copy",
    photograph: "Customer Photograph",
};

const COMMON_REJECTION_REASONS = [
    "Blurry or unreadable photo/scan",
    "Expired document",
    "Edges cut off or incomplete image",
    "Name/details do not match booking",
    "Incorrect document type uploaded",
];

function formatDate(date: Date | string) {
    return new Date(date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

function formatDateTime(date: Date | string) {
    return new Date(date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function isPdf(url: string | null | undefined): boolean {
    if (!url) return false;
    const clean = url.toLowerCase().split('?')[0].split('#')[0];
    return clean.endsWith('.pdf') || clean.includes('/pdf');
}

export default function CheckInsList({
    initialCheckIns,
}: {
    initialCheckIns: CheckInItem[];
}) {
    const [checkIns, setCheckIns] = useState<CheckInItem[]>(initialCheckIns);
    const [selectedCheckIn, setSelectedCheckIn] = useState<CheckInItem | null>(null);
    const [previewDoc, setPreviewDoc] = useState<CheckInDocumentItem | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");

    // Rejection prompt state
    const [rejectingDocId, setRejectingDocId] = useState<string | null>(null);
    const [customReason, setCustomReason] = useState("");
    const [selectedPresetReason, setSelectedPresetReason] = useState("");

    const [isPending, startTransition] = useTransition();
    const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
    const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    // Filter check-ins
    const filteredCheckIns = checkIns.filter((item) => {
        const matchesStatus =
            statusFilter === "all" ? true : item.status === statusFilter;

        const customerName = `${item.customer?.firstName ?? ""} ${item.customer?.lastName ?? ""}`.toLowerCase();
        const customerEmail = (item.customer?.email ?? "").toLowerCase();
        const customerPhone = (item.customer?.phone ?? "").toLowerCase();
        const bookingNum = (item.booking.bookingNumber ?? "").toLowerCase();
        const q = searchQuery.toLowerCase().trim();

        const matchesQuery =
            !q ||
            customerName.includes(q) ||
            customerEmail.includes(q) ||
            customerPhone.includes(q) ||
            bookingNum.includes(q);

        return matchesStatus && matchesQuery;
    });

    const pendingCount = checkIns.filter((c) => c.status === "pending").length;
    const approvedCount = checkIns.filter((c) => c.status === "approved").length;
    const rejectedCount = checkIns.filter((c) => c.status === "rejected").length;

    // Handle single document status update
    async function handleDocumentStatus(documentId: string, status: 'approved' | 'rejected' | 'pending', reason?: string) {
        setActionLoadingId(documentId);
        setActionMessage(null);

        startTransition(async () => {
            const res = await updateCheckInDocumentStatus({
                documentId,
                status,
                rejectedReason: reason,
            });

            if (res.success) {
                // Update local state
                const now = new Date();
                setCheckIns((prev) =>
                    prev.map((ci) => ({
                        ...ci,
                        documents: ci.documents.map((doc) =>
                            doc.id === documentId
                                ? {
                                      ...doc,
                                      status,
                                      rejectedReason: status === 'rejected' ? (reason ?? 'Rejected') : null,
                                      approvedAt: status === 'approved' ? now : null,
                                      rejectedAt: status === 'rejected' ? now : null,
                                  }
                                : doc
                        ),
                    }))
                );

                if (selectedCheckIn) {
                    setSelectedCheckIn((prev) =>
                        prev
                            ? {
                                  ...prev,
                                  documents: prev.documents.map((doc) =>
                                      doc.id === documentId
                                          ? {
                                                ...doc,
                                                status,
                                                rejectedReason: status === 'rejected' ? (reason ?? 'Rejected') : null,
                                                approvedAt: status === 'approved' ? now : null,
                                                rejectedAt: status === 'rejected' ? now : null,
                                            }
                                          : doc
                                  ),
                              }
                            : null
                    );
                }

                setRejectingDocId(null);
                setCustomReason("");
                setSelectedPresetReason("");
                setActionMessage({ type: 'success', text: `Document marked as ${status}.` });
            } else {
                setActionMessage({ type: 'error', text: res.error || 'Failed to update document status' });
            }
            setActionLoadingId(null);
        });
    }

    // Handle overall check-in status update
    async function handleCheckInStatus(checkInId: string, status: 'approved' | 'rejected' | 'pending') {
        setActionLoadingId(`checkin-${checkInId}`);
        setActionMessage(null);

        startTransition(async () => {
            const res = await updateOnlineCheckInStatus({
                checkInId,
                status,
            });

            if (res.success) {
                const now = new Date();
                setCheckIns((prev) =>
                    prev.map((ci) => {
                        if (ci.id !== checkInId) return ci;
                        return {
                            ...ci,
                            status,
                            documents:
                                status === 'approved'
                                    ? ci.documents.map((d) => ({
                                          ...d,
                                          status: 'approved',
                                          approvedAt: d.approvedAt ?? now,
                                          rejectedReason: null,
                                      }))
                                    : ci.documents,
                        };
                    })
                );

                if (selectedCheckIn && selectedCheckIn.id === checkInId) {
                    setSelectedCheckIn((prev) =>
                        prev
                            ? {
                                  ...prev,
                                  status,
                                  documents:
                                      status === 'approved'
                                          ? prev.documents.map((d) => ({
                                                ...d,
                                                status: 'approved',
                                                approvedAt: d.approvedAt ?? now,
                                                rejectedReason: null,
                                            }))
                                          : prev.documents,
                              }
                            : null
                    );
                }

                setActionMessage({ type: 'success', text: `Online check-in successfully marked as ${status}!` });
            } else {
                setActionMessage({ type: 'error', text: res.error || 'Failed to update check-in status' });
            }
            setActionLoadingId(null);
        });
    }

    return (
        <div className="flex flex-col gap-[1.875rem]">
            {/* Header */}
            <div>
                <h1 className="text-[1.75rem] font-semibold text-[#1A1A1A]">
                    Online Check-ins
                </h1>
                <p className="text-[0.9375rem] text-[#7A7A7A]">
                    Review identity documents, approve or reject them with reasons, and authorize customer check-ins.
                </p>
            </div>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-2 gap-[1.25rem] sm:grid-cols-4">
                <div className="rounded-[0.75rem] border border-[#E6E1E8] bg-white p-[1.25rem]">
                    <span className="block text-[1.5rem] font-semibold text-[#1A1A1A]">
                        {checkIns.length}
                    </span>
                    <span className="block text-[0.8125rem] text-[#7A7A7A]">
                        Total Check-ins
                    </span>
                </div>
                <div className="rounded-[0.75rem] border border-[#E6E1E8] bg-white p-[1.25rem]">
                    <span className="block text-[1.5rem] font-semibold text-amber-600">
                        {pendingCount}
                    </span>
                    <span className="block text-[0.8125rem] text-[#7A7A7A]">
                        Pending Review
                    </span>
                </div>
                <div className="rounded-[0.75rem] border border-[#E6E1E8] bg-white p-[1.25rem]">
                    <span className="block text-[1.5rem] font-semibold text-emerald-600">
                        {approvedCount}
                    </span>
                    <span className="block text-[0.8125rem] text-[#7A7A7A]">
                        Approved
                    </span>
                </div>
                <div className="rounded-[0.75rem] border border-[#E6E1E8] bg-white p-[1.25rem]">
                    <span className="block text-[1.5rem] font-semibold text-rose-600">
                        {rejectedCount}
                    </span>
                    <span className="block text-[0.8125rem] text-[#7A7A7A]">
                        Rejected
                    </span>
                </div>
            </div>

            {/* Controls: Search & Tabs */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                {/* Status Tabs */}
                <div className="flex rounded-lg border border-[#E6E1E8] bg-white p-1">
                    {(
                        [
                            { id: "all", label: "All", count: checkIns.length },
                            { id: "pending", label: "Pending", count: pendingCount },
                            { id: "approved", label: "Approved", count: approvedCount },
                            { id: "rejected", label: "Rejected", count: rejectedCount },
                        ] as const
                    ).map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setStatusFilter(tab.id)}
                            className={`flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                                statusFilter === tab.id
                                    ? "bg-[#601B59] text-white"
                                    : "text-[#666] hover:text-[#1A1A1A]"
                            }`}
                        >
                            <span>{tab.label}</span>
                            <span
                                className={`rounded-full px-1.5 py-0.2 text-[0.625rem] ${
                                    statusFilter === tab.id
                                        ? "bg-white/20 text-white"
                                        : "bg-gray-100 text-gray-600"
                                }`}
                            >
                                {tab.count}
                            </span>
                        </button>
                    ))}
                </div>

                {/* Search */}
                <div className="relative w-full sm:w-80">
                    <Search
                        size={16}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search name, email, booking..."
                        className="w-full rounded-lg border border-[#E6E1E8] bg-white py-2 pl-9 pr-4 text-xs font-medium text-gray-800 placeholder-gray-400 focus:border-[#601B59] focus:outline-none"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => setSearchQuery("")}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                        >
                            <X size={14} />
                        </button>
                    )}
                </div>
            </div>

            {/* Check-ins Table */}
            <div className="overflow-hidden rounded-[0.75rem] border border-[#E6E1E8] bg-white shadow-sm">
                {filteredCheckIns.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                        <FileCheck2 size={40} className="text-gray-300 mb-3" />
                        <p className="text-base font-semibold text-gray-700">No check-ins found</p>
                        <p className="text-xs text-gray-400 mt-1 max-w-sm">
                            {searchQuery
                                ? "No check-ins match your search criteria. Try a different query."
                                : "There are currently no online check-ins in this category."}
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="border-b border-[#E6E1E8] bg-[#FBF9FB] text-[0.6875rem] uppercase tracking-wider text-[#7A7A7A]">
                                <tr>
                                    <th className="px-5 py-3 font-semibold">Customer</th>
                                    <th className="px-5 py-3 font-semibold">Booking</th>
                                    <th className="px-5 py-3 font-semibold">Rental Dates</th>
                                    <th className="px-5 py-3 font-semibold">Documents</th>
                                    <th className="px-5 py-3 font-semibold">Status</th>
                                    <th className="px-5 py-3 font-semibold">Submitted</th>
                                    <th className="px-5 py-3 font-semibold text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#F0EDF1]">
                                {filteredCheckIns.map((ci) => {
                                    const customerName = ci.customer
                                        ? `${ci.customer.firstName ?? ""} ${ci.customer.lastName ?? ""}`.trim() || "Anonymous"
                                        : "Unknown Customer";

                                    const docTotal = ci.documents.length;
                                    const docApproved = ci.documents.filter((d) => d.status === 'approved').length;
                                    const docRejected = ci.documents.filter((d) => d.status === 'rejected').length;

                                    return (
                                        <tr
                                            key={ci.id}
                                            className="transition-colors hover:bg-gray-50/70"
                                        >
                                            <td className="px-5 py-3.5">
                                                <div className="flex flex-col">
                                                    <span className="font-semibold text-gray-900">
                                                        {customerName}
                                                    </span>
                                                    <span className="text-gray-500 text-[0.6875rem]">
                                                        {ci.customer?.email ?? "No email"}
                                                    </span>
                                                    {ci.customer?.phone && (
                                                        <span className="text-gray-400 text-[0.6875rem]">
                                                            {ci.customer.phone}
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <span className="font-semibold text-[#601B59] bg-[#F4EFF5] px-2 py-0.5 rounded">
                                                    {ci.booking.bookingNumber ?? "Unassigned"}
                                                </span>
                                            </td>
                                            <td className="px-5 py-3.5 text-gray-600">
                                                <div className="flex flex-col">
                                                    <span>Pick-up: {ci.cart.pickUpDate}</span>
                                                    <span className="text-gray-400">Return: {ci.cart.returnDate}</span>
                                                </div>
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                    <span className="font-semibold text-gray-800">
                                                        {docTotal} docs
                                                    </span>
                                                    {docApproved > 0 && (
                                                        <span className="rounded-full bg-emerald-50 px-2 py-0.2 text-[0.625rem] font-semibold text-emerald-700">
                                                            {docApproved} approved
                                                        </span>
                                                    )}
                                                    {docRejected > 0 && (
                                                        <span className="rounded-full bg-rose-50 px-2 py-0.2 text-[0.625rem] font-semibold text-rose-700">
                                                            {docRejected} rejected
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <span
                                                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.6875rem] font-semibold capitalize ${
                                                        ci.status === "approved"
                                                            ? "bg-emerald-100 text-emerald-800"
                                                            : ci.status === "rejected"
                                                            ? "bg-rose-100 text-rose-800"
                                                            : "bg-amber-100 text-amber-800"
                                                    }`}
                                                >
                                                    <span
                                                        className={`h-1.5 w-1.5 rounded-full ${
                                                            ci.status === "approved"
                                                                ? "bg-emerald-600"
                                                                : ci.status === "rejected"
                                                                ? "bg-rose-600"
                                                                : "bg-amber-600"
                                                        }`}
                                                    />
                                                    {ci.status}
                                                </span>
                                            </td>
                                            <td className="px-5 py-3.5 text-gray-500 whitespace-nowrap">
                                                {formatDate(ci.createdAt)}
                                            </td>
                                            <td className="px-5 py-3.5 text-right whitespace-nowrap">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setSelectedCheckIn(ci);
                                                        setActionMessage(null);
                                                    }}
                                                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#601B59] px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-opacity hover:opacity-90 cursor-pointer"
                                                >
                                                    <Eye size={13} />
                                                    <span>Review</span>
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* REVIEW MODAL */}
            {selectedCheckIn && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in duration-200"
                    onClick={() => {
                        setSelectedCheckIn(null);
                        setRejectingDocId(null);
                    }}
                >
                    <div
                        className="flex max-h-[92vh] w-full max-w-[56rem] flex-col overflow-hidden rounded-[1rem] bg-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Modal Header */}
                        <div className="flex items-center justify-between border-b border-[#E6E1E8] px-6 py-4 bg-[#FAFAFA]">
                            <div>
                                <div className="flex items-center gap-3">
                                    <h3 className="text-lg font-bold text-gray-900">
                                        Check-in Review: {selectedCheckIn.booking.bookingNumber ?? "Unassigned"}
                                    </h3>
                                    <span
                                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                                            selectedCheckIn.status === "approved"
                                                ? "bg-emerald-100 text-emerald-800"
                                                : selectedCheckIn.status === "rejected"
                                                ? "bg-rose-100 text-rose-800"
                                                : "bg-amber-100 text-amber-800"
                                        }`}
                                    >
                                        Check-in {selectedCheckIn.status}
                                    </span>
                                </div>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    Submitted {formatDateTime(selectedCheckIn.createdAt)}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setSelectedCheckIn(null)}
                                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors cursor-pointer"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Customer & Rental summary banner */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 border-b border-[#E6E1E8] bg-white p-4 text-xs">
                            <div className="flex items-start gap-2.5">
                                <User size={16} className="text-[#601B59] shrink-0 mt-0.5" />
                                <div>
                                    <p className="font-semibold text-gray-900">
                                        {selectedCheckIn.customer
                                            ? `${selectedCheckIn.customer.firstName ?? ""} ${selectedCheckIn.customer.lastName ?? ""}`.trim() || "Anonymous"
                                            : "Unknown Customer"}
                                    </p>
                                    <p className="text-gray-500">{selectedCheckIn.customer?.email ?? "No email"}</p>
                                    <p className="text-gray-500">{selectedCheckIn.customer?.phone ?? "No phone"}</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-2.5">
                                <Calendar size={16} className="text-[#601B59] shrink-0 mt-0.5" />
                                <div>
                                    <p className="font-semibold text-gray-900">Rental Period</p>
                                    <p className="text-gray-500">Pick-up: {selectedCheckIn.cart.pickUpDate} ({selectedCheckIn.cart.pickUpTime})</p>
                                    <p className="text-gray-500">Return: {selectedCheckIn.cart.returnDate} ({selectedCheckIn.cart.returnTime})</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-2.5">
                                <ShieldCheck size={16} className="text-[#601B59] shrink-0 mt-0.5" />
                                <div>
                                    <p className="font-semibold text-gray-900">Document Status</p>
                                    <p className="text-gray-500">
                                        {selectedCheckIn.documents.filter((d) => d.status === 'approved').length} of {selectedCheckIn.documents.length} Approved
                                    </p>
                                    {selectedCheckIn.documents.some((d) => d.status === 'rejected') && (
                                        <p className="text-rose-600 font-medium">
                                            {selectedCheckIn.documents.filter((d) => d.status === 'rejected').length} Rejected
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Flash message if any */}
                        {actionMessage && (
                            <div
                                className={`px-6 py-2.5 text-xs font-semibold flex items-center justify-between ${
                                    actionMessage.type === 'success'
                                        ? 'bg-emerald-50 text-emerald-800 border-b border-emerald-200'
                                        : 'bg-rose-50 text-rose-800 border-b border-rose-200'
                                }`}
                            >
                                <span>{actionMessage.text}</span>
                                <button
                                    type="button"
                                    onClick={() => setActionMessage(null)}
                                    className="cursor-pointer font-bold"
                                >
                                    ✕
                                </button>
                            </div>
                        )}

                        {/* Documents Body */}
                        <div className="flex-1 overflow-y-auto p-6">
                            <h4 className="text-sm font-bold text-gray-900 mb-4">
                                Uploaded Documents ({selectedCheckIn.documents.length})
                            </h4>

                            {selectedCheckIn.documents.length === 0 ? (
                                <p className="text-xs text-gray-400 italic">No documents uploaded for this check-in yet.</p>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {selectedCheckIn.documents.map((doc) => {
                                        const docLabel = DOCUMENT_TYPE_LABELS[doc.documentType] ?? doc.documentType;
                                        const isDocumentPdf = isPdf(doc.publicLink);
                                        const isDocApproved = doc.status === 'approved';
                                        const isDocRejected = doc.status === 'rejected';
                                        const isDocPending = !isDocApproved && !isDocRejected;
                                        const isDocLoading = actionLoadingId === doc.id;

                                        return (
                                            <div
                                                key={doc.id}
                                                className={`flex flex-col rounded-xl border p-4 transition-all ${
                                                    isDocApproved
                                                        ? 'border-emerald-200 bg-emerald-50/20'
                                                        : isDocRejected
                                                        ? 'border-rose-200 bg-rose-50/20'
                                                        : 'border-[#E6E1E8] bg-white'
                                                }`}
                                            >
                                                {/* Card Header */}
                                                <div className="flex items-start justify-between gap-2 mb-3">
                                                    <div>
                                                        <h5 className="font-bold text-gray-900 text-sm">
                                                            {docLabel}
                                                        </h5>
                                                        <p className="text-[0.6875rem] text-gray-400">
                                                            Uploaded: {formatDateTime(doc.createdAt)}
                                                        </p>
                                                    </div>

                                                    <span
                                                        className={`rounded-full px-2 py-0.5 text-[0.6875rem] font-bold capitalize ${
                                                            isDocApproved
                                                                ? 'bg-emerald-100 text-emerald-800'
                                                                : isDocRejected
                                                                ? 'bg-rose-100 text-rose-800'
                                                                : 'bg-amber-100 text-amber-800'
                                                        }`}
                                                    >
                                                        {doc.status}
                                                    </span>
                                                </div>

                                                {/* Thumbnail preview */}
                                                <div className="relative mb-3 h-44 w-full overflow-hidden rounded-lg border border-gray-200 bg-gray-50 flex items-center justify-center group">
                                                    {doc.publicLink ? (
                                                        isDocumentPdf ? (
                                                            <div className="flex flex-col items-center justify-center p-4 text-center">
                                                                <FileText size={36} className="text-[#601B59] mb-1" />
                                                                <span className="text-xs font-semibold text-gray-700">PDF Document</span>
                                                                <a
                                                                    href={doc.publicLink}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="mt-2 inline-flex items-center gap-1 text-[0.75rem] font-medium text-[#601B59] hover:underline"
                                                                >
                                                                    <ExternalLink size={12} />
                                                                    Open in new tab
                                                                </a>
                                                            </div>
                                                        ) : (
                                                            <>
                                                                <img
                                                                    src={doc.publicLink}
                                                                    alt={docLabel}
                                                                    className="h-full w-full object-contain transition-transform group-hover:scale-105"
                                                                />
                                                                <div
                                                                    onClick={() => setPreviewDoc(doc)}
                                                                    className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity cursor-pointer"
                                                                >
                                                                    <div className="flex items-center gap-1.5 bg-black/70 px-3 py-1.5 rounded-full text-xs font-medium">
                                                                        <Eye size={14} />
                                                                        <span>Zoom View</span>
                                                                    </div>
                                                                </div>
                                                            </>
                                                        )
                                                    ) : (
                                                        <div className="text-center p-4 text-gray-400 text-xs">
                                                            No public link available
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Rejection reason banner */}
                                                {isDocRejected && doc.rejectedReason && (
                                                    <div className="mb-3 rounded-lg bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-800 flex items-start gap-2">
                                                        <AlertCircle size={15} className="shrink-0 mt-0.5 text-rose-600" />
                                                        <div>
                                                            <span className="font-semibold block">Reason for rejection:</span>
                                                            <span className="text-[0.8125rem]">{doc.rejectedReason}</span>
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Inline rejection prompt */}
                                                {rejectingDocId === doc.id ? (
                                                    <div className="mt-2 flex flex-col gap-2 rounded-lg border border-rose-200 bg-rose-50/50 p-3 animate-in fade-in duration-150">
                                                        <span className="text-xs font-bold text-rose-900">
                                                            Select or enter rejection reason:
                                                        </span>

                                                        <div className="flex flex-col gap-1">
                                                            {COMMON_REJECTION_REASONS.map((reason) => (
                                                                <button
                                                                    key={reason}
                                                                    type="button"
                                                                    onClick={() => {
                                                                        setSelectedPresetReason(reason);
                                                                        setCustomReason("");
                                                                    }}
                                                                    className={`text-left text-[0.75rem] px-2 py-1 rounded transition-colors cursor-pointer ${
                                                                        selectedPresetReason === reason
                                                                            ? 'bg-rose-200 font-semibold text-rose-900'
                                                                            : 'hover:bg-rose-100 text-gray-700'
                                                                    }`}
                                                                >
                                                                    • {reason}
                                                                </button>
                                                            ))}
                                                        </div>

                                                        <input
                                                            type="text"
                                                            value={customReason}
                                                            onChange={(e) => {
                                                                setCustomReason(e.target.value);
                                                                setSelectedPresetReason("");
                                                            }}
                                                            placeholder="Or type custom reason..."
                                                            className="w-full rounded border border-rose-300 bg-white px-2.5 py-1 text-xs text-gray-800 focus:outline-none"
                                                        />

                                                        <div className="flex items-center justify-end gap-2 mt-1">
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setRejectingDocId(null);
                                                                    setCustomReason("");
                                                                    setSelectedPresetReason("");
                                                                }}
                                                                className="px-2.5 py-1 text-xs text-gray-500 hover:text-gray-800 cursor-pointer"
                                                            >
                                                                Cancel
                                                            </button>
                                                            <button
                                                                type="button"
                                                                disabled={isDocLoading || (!selectedPresetReason && !customReason.trim())}
                                                                onClick={() =>
                                                                    handleDocumentStatus(
                                                                        doc.id,
                                                                        'rejected',
                                                                        customReason.trim() || selectedPresetReason
                                                                    )
                                                                }
                                                                className="rounded bg-rose-600 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                                                            >
                                                                Confirm Rejection
                                                            </button>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    /* Action Buttons for Document */
                                                    <div className="mt-auto flex items-center justify-between gap-2 pt-2 border-t border-gray-100">
                                                        {doc.publicLink && (
                                                            <a
                                                                href={doc.publicLink}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="inline-flex items-center gap-1 text-[0.75rem] text-gray-500 hover:text-gray-900 font-medium"
                                                            >
                                                                <ExternalLink size={12} />
                                                                Direct Link
                                                            </a>
                                                        )}

                                                        <div className="flex items-center gap-2 ml-auto">
                                                            {/* Reject button */}
                                                            <button
                                                                type="button"
                                                                disabled={isDocLoading}
                                                                onClick={() => {
                                                                    setRejectingDocId(doc.id);
                                                                    setSelectedPresetReason("");
                                                                    setCustomReason(doc.rejectedReason ?? "");
                                                                }}
                                                                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                                                                    isDocRejected
                                                                        ? 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                                                                        : 'border border-rose-300 text-rose-700 hover:bg-rose-50'
                                                                }`}
                                                            >
                                                                <XCircle size={13} />
                                                                <span>{isDocRejected ? 'Edit Rejection' : 'Reject'}</span>
                                                            </button>

                                                            {/* Approve button */}
                                                            <button
                                                                type="button"
                                                                disabled={isDocLoading || isDocApproved}
                                                                onClick={() => handleDocumentStatus(doc.id, 'approved')}
                                                                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                                                                    isDocApproved
                                                                        ? 'bg-emerald-100 text-emerald-800 opacity-80 cursor-default'
                                                                        : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs'
                                                                }`}
                                                            >
                                                                {isDocLoading ? (
                                                                    <Loader2 size={13} className="animate-spin" />
                                                                ) : (
                                                                    <CheckCircle2 size={13} />
                                                                )}
                                                                <span>{isDocApproved ? 'Approved' : 'Approve'}</span>
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Modal Footer: Final Check-in Actions */}
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E6E1E8] bg-[#FBF9FB] px-6 py-4">
                            <div className="flex items-center gap-2 text-xs text-gray-500">
                                <span>Check-in Status:</span>
                                <span className="font-bold text-gray-900 uppercase tracking-wide">
                                    {selectedCheckIn.status}
                                </span>
                            </div>

                            <div className="flex items-center gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setSelectedCheckIn(null)}
                                    className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                                >
                                    Close
                                </button>

                                {selectedCheckIn.status !== 'rejected' && (
                                    <button
                                        type="button"
                                        disabled={isPending}
                                        onClick={() => handleCheckInStatus(selectedCheckIn.id, 'rejected')}
                                        className="rounded-lg border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                                    >
                                        Reject Check-in
                                    </button>
                                )}

                                <button
                                    type="button"
                                    disabled={isPending || selectedCheckIn.status === 'approved'}
                                    onClick={() => handleCheckInStatus(selectedCheckIn.id, 'approved')}
                                    className={`inline-flex items-center gap-1.5 rounded-lg px-5 py-2 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer ${
                                        selectedCheckIn.status === 'approved'
                                            ? 'bg-emerald-600/80 cursor-default'
                                            : 'bg-emerald-600 hover:bg-emerald-700'
                                    }`}
                                >
                                    {actionLoadingId === `checkin-${selectedCheckIn.id}` ? (
                                        <Loader2 size={14} className="animate-spin" />
                                    ) : (
                                        <Check size={14} strokeWidth={3} />
                                    )}
                                    <span>
                                        {selectedCheckIn.status === 'approved'
                                            ? 'Check-in Approved ✓'
                                            : 'Approve Online Check-in'}
                                    </span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* FULL SIZE IMAGE PREVIEW MODAL */}
            {previewDoc && (
                <div
                    className="fixed inset-0 z-60 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-in fade-in duration-150"
                    onClick={() => setPreviewDoc(null)}
                >
                    <div
                        className="relative max-h-[90vh] max-w-[90vw] overflow-hidden rounded-xl bg-white shadow-2xl flex flex-col"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 bg-gray-50">
                            <span className="font-bold text-sm text-gray-800">
                                {DOCUMENT_TYPE_LABELS[previewDoc.documentType] ?? previewDoc.documentType}
                            </span>
                            <div className="flex items-center gap-2">
                                {previewDoc.publicLink && (
                                    <a
                                        href={previewDoc.publicLink}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-xs text-[#601B59] hover:underline font-medium inline-flex items-center gap-1 mr-2"
                                    >
                                        <ExternalLink size={13} /> Open full resolution
                                    </a>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setPreviewDoc(null)}
                                    className="rounded p-1 text-gray-400 hover:bg-gray-200 hover:text-gray-700 cursor-pointer"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                        </div>

                        <div className="p-4 flex items-center justify-center bg-[#1A1A1A] max-h-[80vh] overflow-auto">
                            {previewDoc.publicLink ? (
                                <img
                                    src={previewDoc.publicLink}
                                    alt="Document Full Preview"
                                    className="max-h-[75vh] max-w-full object-contain rounded"
                                />
                            ) : (
                                <p className="text-gray-400 text-sm">Image unavailable</p>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

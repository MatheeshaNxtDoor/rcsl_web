'use client';

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
    AlertCircle,
    CheckCircle2,
    Download,
    Loader2,
    X,
} from "lucide-react";

type ImportBookingModalProps = {
    isOpen: boolean;
    onClose: () => void;
};

export default function ImportBookingModal({
    isOpen,
    onClose,
}: ImportBookingModalProps) {
    const router = useRouter();

    const [hqId, setHqId] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    if (!isOpen) return null;

    function handleClose() {
        if (isSubmitting) return;
        setHqId("");
        setError(null);
        setSuccessMessage(null);
        onClose();
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();

        const trimmed = hqId.trim();
        const parsedId = Number(trimmed);

        if (!trimmed || !Number.isInteger(parsedId) || parsedId <= 0) {
            setError("Please enter a valid numeric HQ Reservation ID (e.g. 10423).");
            return;
        }

        setIsSubmitting(true);
        setError(null);
        setSuccessMessage(null);

        try {
            const response = await fetch("/api/webhook", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    action: "created",
                    data: {
                        id: parsedId,
                    },
                }),
            });

            const data = await response.json().catch(() => null);

            if (!response.ok) {
                throw new Error(
                    data?.error ||
                    data?.message ||
                    `Server responded with status ${response.status}`
                );
            }

            setSuccessMessage(
                `Import initiated for HQ Reservation #${parsedId}! The booking is being imported and synchronized in the background.`
            );
            setHqId("");
            router.refresh();
        } catch (err: unknown) {
            const message =
                err instanceof Error ? err.message : "Failed to import booking.";
            console.error("Booking import error:", err);
            setError(message);
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-[1.25rem] backdrop-blur-sm"
            onClick={handleClose}
        >
            <div
                className="flex w-full max-w-[28rem] flex-col overflow-hidden rounded-[1rem] bg-white shadow-2xl border border-[#E6E1E8] animate-in fade-in-0 zoom-in-95 duration-150"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <header className="flex items-center justify-between border-b border-[#E6E1E8] px-[1.5rem] py-[1.125rem]">
                    <div className="flex items-center gap-[0.625rem]">
                        <div className="flex h-[2.25rem] w-[2.25rem] items-center justify-center rounded-lg bg-[#FAF5F9] text-[#601B59] border border-[#601B59]/10">
                            <Download size={18} />
                        </div>
                        <div>
                            <h3 className="text-[1.125rem] font-semibold text-[#1A1A1A]">
                                Import Booking
                            </h3>
                            <p className="text-[0.75rem] text-[#7A7A7A]">
                                Sync a missing reservation from HQ Rental Software
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={isSubmitting}
                        className="rounded-[0.5rem] p-[0.375rem] text-[#7A7A7A] transition-colors hover:bg-[#F4EFF5] hover:text-[#1A1A1A] disabled:opacity-50"
                        aria-label="Close modal"
                    >
                        <X size={20} />
                    </button>
                </header>

                {/* Form */}
                <form onSubmit={handleSubmit} className="flex flex-col">
                    <div className="p-[1.5rem] space-y-[1.125rem]">
                        {/* Error Alert */}
                        {error && (
                            <div className="flex items-start gap-[0.625rem] rounded-[0.5rem] bg-red-50 p-[0.75rem] text-[0.8125rem] text-red-700 border border-red-200">
                                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                                <span>{error}</span>
                            </div>
                        )}

                        {/* Success Alert */}
                        {successMessage && (
                            <div className="flex items-start gap-[0.625rem] rounded-[0.5rem] bg-emerald-50 p-[0.75rem] text-[0.8125rem] text-emerald-800 border border-emerald-200">
                                <CheckCircle2 size={16} className="shrink-0 mt-0.5 text-emerald-600" />
                                <span>{successMessage}</span>
                            </div>
                        )}

                        {/* Input Field */}
                        <div className="space-y-[0.375rem]">
                            <label
                                htmlFor="hq-id-input"
                                className="block text-[0.8125rem] font-semibold text-[#1A1A1A]"
                            >
                                HQ Reservation ID <span className="text-red-500">*</span>
                            </label>
                            <input
                                id="hq-id-input"
                                type="text"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                placeholder="e.g. 10423"
                                value={hqId}
                                onChange={(e) => setHqId(e.target.value.replace(/\D/g, ""))}
                                disabled={isSubmitting}
                                autoFocus
                                required
                                className="w-full rounded-[0.5rem] border border-[#E6E1E8] bg-white px-[0.75rem] py-[0.625rem] text-[0.875rem] text-[#1A1A1A] outline-none transition-colors focus:border-[#601B59] focus:ring-1 focus:ring-[#601B59] disabled:bg-gray-50 disabled:text-gray-400"
                            />
                            <p className="text-[0.75rem] text-[#7A7A7A]">
                                Enter the numeric ID of the reservation in HQ. The system will call the webhook to fetch and import the booking, customer profile, and vehicle cart.
                            </p>
                        </div>
                    </div>

                    {/* Footer Actions */}
                    <footer className="flex items-center justify-end gap-[0.75rem] border-t border-[#E6E1E8] bg-[#FAF8FB] px-[1.5rem] py-[1rem]">
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={isSubmitting}
                            className="rounded-[0.5rem] border border-[#E6E1E8] bg-white px-[1rem] py-[0.5rem] text-[0.875rem] font-medium text-[#4D4D4D] transition-colors hover:bg-[#F4EFF5] disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting || !hqId.trim()}
                            className="flex items-center gap-[0.5rem] rounded-[0.5rem] bg-[#601B59] px-[1rem] py-[0.5rem] text-[0.875rem] font-medium text-white transition-colors hover:bg-[#761B6F] disabled:opacity-50 shadow-sm"
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 size={16} className="animate-spin" />
                                    Importing...
                                </>
                            ) : (
                                <>
                                    <Download size={16} />
                                    Import Booking
                                </>
                            )}
                        </button>
                    </footer>
                </form>
            </div>
        </div>
    );
}

'use client';

import { useMemo, useState } from "react";
import {
    Calendar,
    CalendarDays,
    CheckSquare,
    Clock,
    Copy,
    ExternalLink,
    Loader2,
    MapPin,
    Search,
    ShoppingCart,
    Square,
    Tag,
    Trash2,
    User,
    UserCheck,
    UserX,
    X,
} from "lucide-react";
import { deleteMultipleSavedCarts, deleteSavedCart } from "@/app/[locale]/admin/actions";

export type CartItem = {
    id: string;
    customerId: string | null;
    customerName: string | null;
    customerPhone: string | null;
    isOccupied: boolean;
    pickUpDate: string;
    pickUpTime: string;
    returnDate: string;
    returnTime: string;
    pickUpLocation: number;
    returnLocation: number;
    brandId: number;
    vehicleClassId: number;
    couponCode: string | null;
    manualDiscount: string | null;
    manualDiscountIsPercentage: boolean | null;
    transactionId: string | null;
    transactionAmount: string | null;
    transactionCurrency: string | null;
    transactionStatus: string | null;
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

export default function CartsList({ initialCarts }: { initialCarts: CartItem[] }) {
    const [items, setItems] = useState<CartItem[]>(initialCarts);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<"all" | "occupied" | "unoccupied">("all");
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [selectedCart, setSelectedCart] = useState<CartItem | null>(null);

    // Deletion states
    const [singleToDelete, setSingleToDelete] = useState<CartItem | null>(null);
    const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState<string | null>(null);
    const [copiedId, setCopiedId] = useState<string | null>(null);

    const filtered = useMemo(() => {
        return items.filter((cart) => {
            if (statusFilter === "occupied" && !cart.isOccupied) return false;
            if (statusFilter === "unoccupied" && cart.isOccupied) return false;

            if (!search.trim()) return true;
            const query = search.toLowerCase();

            return (
                cart.id.toLowerCase().includes(query) ||
                (cart.customerName && cart.customerName.toLowerCase().includes(query)) ||
                (cart.customerPhone && cart.customerPhone.toLowerCase().includes(query)) ||
                (cart.couponCode && cart.couponCode.toLowerCase().includes(query)) ||
                cart.pickUpDate.includes(query) ||
                cart.returnDate.includes(query)
            );
        });
    }, [items, search, statusFilter]);

    const allFilteredSelected =
        filtered.length > 0 && filtered.every((cart) => selectedIds.has(cart.id));

    function toggleSelectAll() {
        if (allFilteredSelected) {
            setSelectedIds(new Set());
        } else {
            const next = new Set(selectedIds);
            filtered.forEach((cart) => next.add(cart.id));
            setSelectedIds(next);
        }
    }

    function toggleSelectOne(id: string) {
        const next = new Set(selectedIds);
        if (next.has(id)) {
            next.delete(id);
        } else {
            next.add(id);
        }
        setSelectedIds(next);
    }

    async function handleConfirmSingleDelete() {
        if (!singleToDelete) return;
        setIsDeleting(true);
        setDeleteError(null);

        try {
            const res = await deleteSavedCart(singleToDelete.id);
            if (res.success) {
                setItems((prev) => prev.filter((it) => it.id !== singleToDelete.id));
                setSelectedIds((prev) => {
                    const next = new Set(prev);
                    next.delete(singleToDelete.id);
                    return next;
                });
                if (selectedCart?.id === singleToDelete.id) {
                    setSelectedCart(null);
                }
                setSingleToDelete(null);
            } else {
                setDeleteError(res.error || "Failed to delete cart.");
            }
        } catch {
            setDeleteError("An unexpected error occurred while deleting the cart.");
        } finally {
            setIsDeleting(false);
        }
    }

    async function handleConfirmBulkDelete() {
        const idsArray = Array.from(selectedIds);
        if (idsArray.length === 0) return;

        setIsDeleting(true);
        setDeleteError(null);

        try {
            const res = await deleteMultipleSavedCarts(idsArray);
            if (res.success) {
                const deletedSet = new Set(idsArray);
                setItems((prev) => prev.filter((it) => !deletedSet.has(it.id)));
                setSelectedIds(new Set());
                if (selectedCart && deletedSet.has(selectedCart.id)) {
                    setSelectedCart(null);
                }
                setShowBulkDeleteConfirm(false);
            } else {
                setDeleteError(res.error || "Failed to delete selected carts.");
            }
        } catch {
            setDeleteError("An unexpected error occurred while deleting selected carts.");
        } finally {
            setIsDeleting(false);
        }
    }

    function copyToClipboard(text: string) {
        navigator.clipboard.writeText(text);
        setCopiedId(text);
        setTimeout(() => setCopiedId(null), 2000);
    }

    const occupiedCount = items.filter((c) => c.isOccupied).length;
    const unoccupiedCount = items.length - occupiedCount;

    return (
        <div className="flex flex-col gap-[1.25rem]">
            {/* Toolbar: Search, Filters & Bulk Actions */}
            <div className="flex flex-wrap items-center justify-between gap-[1rem] rounded-[0.75rem] border border-[#E6E1E8] bg-white p-[1rem]">
                <div className="flex flex-1 flex-wrap items-center gap-[0.75rem]">
                    {/* Search */}
                    <div className="relative min-w-[16rem] max-w-[22rem] flex-1">
                        <Search
                            size={18}
                            className="absolute left-[0.875rem] top-1/2 -translate-y-1/2 text-[#9A9A9A]"
                        />
                        <input
                            type="text"
                            placeholder="Search by ID, customer, coupon..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full rounded-[0.5rem] border border-[#E6E1E8] bg-[#FDFCFD] py-[0.5625rem] pl-[2.5rem] pr-[1rem] text-[0.875rem] text-[#1A1A1A] outline-none transition-colors focus:border-[#601B59] focus:bg-white"
                        />
                    </div>

                    {/* Filter Pills */}
                    <div className="flex items-center rounded-[0.5rem] bg-[#F4EFF5] p-[0.1875rem]">
                        <button
                            type="button"
                            onClick={() => setStatusFilter("all")}
                            className={`rounded-[0.375rem] px-[0.75rem] py-[0.375rem] text-[0.75rem] font-medium transition-colors ${
                                statusFilter === "all"
                                    ? "bg-[#601B59] text-white shadow-xs"
                                    : "text-[#4D4D4D] hover:text-[#1A1A1A]"
                            }`}
                        >
                            All ({items.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setStatusFilter("occupied")}
                            className={`rounded-[0.375rem] px-[0.75rem] py-[0.375rem] text-[0.75rem] font-medium transition-colors ${
                                statusFilter === "occupied"
                                    ? "bg-[#601B59] text-white shadow-xs"
                                    : "text-[#4D4D4D] hover:text-[#1A1A1A]"
                            }`}
                        >
                            Occupied ({occupiedCount})
                        </button>
                        <button
                            type="button"
                            onClick={() => setStatusFilter("unoccupied")}
                            className={`rounded-[0.375rem] px-[0.75rem] py-[0.375rem] text-[0.75rem] font-medium transition-colors ${
                                statusFilter === "unoccupied"
                                    ? "bg-[#601B59] text-white shadow-xs"
                                    : "text-[#4D4D4D] hover:text-[#1A1A1A]"
                            }`}
                        >
                            Unoccupied ({unoccupiedCount})
                        </button>
                    </div>
                </div>

                {/* Bulk delete action when selected */}
                {selectedIds.size > 0 ? (
                    <div className="flex items-center gap-[0.75rem] animate-in fade-in duration-200">
                        <span className="text-[0.8125rem] font-medium text-[#601B59]">
                            {selectedIds.size} selected
                        </span>
                        <button
                            type="button"
                            onClick={() => setShowBulkDeleteConfirm(true)}
                            className="inline-flex items-center gap-[0.375rem] rounded-[0.5rem] bg-red-600 px-[0.875rem] py-[0.4375rem] text-[0.75rem] font-medium text-white transition-opacity hover:bg-red-700"
                        >
                            <Trash2 size={14} />
                            Delete Selected ({selectedIds.size})
                        </button>
                        <button
                            type="button"
                            onClick={() => setSelectedIds(new Set())}
                            className="rounded-[0.5rem] border border-[#E6E1E8] px-[0.625rem] py-[0.4375rem] text-[0.75rem] text-[#7A7A7A] hover:bg-[#F4EFF5]"
                        >
                            Clear
                        </button>
                    </div>
                ) : (
                    <span className="text-[0.8125rem] text-[#7A7A7A]">
                        Showing <strong className="font-semibold text-[#1A1A1A]">{filtered.length}</strong> unbooked carts
                    </span>
                )}
            </div>

            {/* List Table */}
            {filtered.length === 0 ? (
                <div className="rounded-[0.75rem] border border-[#E6E1E8] bg-white p-[3rem] text-center">
                    <div className="mx-auto flex h-[3rem] w-[3rem] items-center justify-center rounded-full bg-[#F4EFF5] text-[#601B59]">
                        <ShoppingCart size={24} />
                    </div>
                    <h3 className="mt-[1rem] text-[1rem] font-semibold text-[#1A1A1A]">
                        No unbooked carts found
                    </h3>
                    <p className="mt-[0.25rem] text-[0.875rem] text-[#7A7A7A]">
                        {search || statusFilter !== "all"
                            ? "Try adjusting your search terms or filter selection."
                            : "There are currently no active carts that lack a booking record."}
                    </p>
                </div>
            ) : (
                <div className="overflow-hidden rounded-[0.75rem] border border-[#E6E1E8] bg-white shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-[0.875rem]">
                            <thead className="border-b border-[#E6E1E8] bg-[#FAF8FB] text-[0.75rem] font-semibold uppercase tracking-wider text-[#7A7A7A]">
                                <tr>
                                    <th className="w-[3rem] px-[1rem] py-[0.875rem]">
                                        <button
                                            type="button"
                                            onClick={toggleSelectAll}
                                            className="flex items-center text-[#601B59]"
                                            title={allFilteredSelected ? "Deselect all" : "Select all"}
                                        >
                                            {allFilteredSelected ? (
                                                <CheckSquare size={18} />
                                            ) : (
                                                <Square size={18} className="text-[#9A9A9A]" />
                                            )}
                                        </button>
                                    </th>
                                    <th className="px-[1.25rem] py-[0.875rem]">Status</th>
                                    <th className="px-[1.25rem] py-[0.875rem]">Customer / User</th>
                                    <th className="px-[1.25rem] py-[0.875rem]">Pick-Up & Return</th>
                                    <th className="px-[1.25rem] py-[0.875rem]">Vehicle & Details</th>
                                    <th className="px-[1.25rem] py-[0.875rem]">Created At</th>
                                    <th className="px-[1.25rem] py-[0.875rem] text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#F0EDF1]">
                                {filtered.map((cart) => {
                                    const isSelected = selectedIds.has(cart.id);

                                    return (
                                        <tr
                                            key={cart.id}
                                            className={`transition-colors cursor-pointer ${
                                                isSelected ? "bg-[#FAF5FB]" : "hover:bg-[#FAF8FB]"
                                            }`}
                                            onClick={() => setSelectedCart(cart)}
                                        >
                                            <td
                                                className="px-[1rem] py-[1rem] align-top"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() => toggleSelectOne(cart.id)}
                                                    className="flex items-center text-[#601B59]"
                                                >
                                                    {isSelected ? (
                                                        <CheckSquare size={18} />
                                                    ) : (
                                                        <Square size={18} className="text-[#B3B3B3]" />
                                                    )}
                                                </button>
                                            </td>

                                            <td className="px-[1.25rem] py-[1rem] align-top">
                                                {cart.isOccupied ? (
                                                    <span className="inline-flex items-center gap-[0.25rem] rounded-full bg-emerald-50 px-[0.625rem] py-[0.1875rem] text-[0.6875rem] font-semibold text-emerald-700">
                                                        <UserCheck size={12} />
                                                        Occupied
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-[0.25rem] rounded-full bg-gray-100 px-[0.625rem] py-[0.1875rem] text-[0.6875rem] font-semibold text-gray-600">
                                                        <UserX size={12} />
                                                        Unoccupied
                                                    </span>
                                                )}
                                                <p className="mt-[0.25rem] font-mono text-[0.6875rem] text-[#9A9A9A]">
                                                    {cart.id.slice(0, 8)}...
                                                </p>
                                            </td>

                                            <td className="px-[1.25rem] py-[1rem] align-top">
                                                {cart.isOccupied ? (
                                                    <div>
                                                        <p className="font-medium text-[#1A1A1A]">
                                                            {cart.customerName || "Registered User"}
                                                        </p>
                                                        {cart.customerPhone && (
                                                            <p className="text-[0.75rem] text-[#7A7A7A]">
                                                                {cart.customerPhone}
                                                            </p>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <div>
                                                        <p className="text-[0.8125rem] font-medium text-[#7A7A7A]">
                                                            Guest / Anonymous
                                                        </p>
                                                        <span className="text-[0.6875rem] text-[#9A9A9A]">
                                                            No user account attached
                                                        </span>
                                                    </div>
                                                )}
                                            </td>

                                            <td className="px-[1.25rem] py-[1rem] align-top text-[0.8125rem]">
                                                <div className="flex items-center gap-[0.375rem] text-[#1A1A1A]">
                                                    <span className="font-medium">Pick-up:</span>
                                                    <span>{cart.pickUpDate}</span>
                                                    <span className="text-[#7A7A7A]">({cart.pickUpTime})</span>
                                                </div>
                                                <div className="mt-[0.125rem] flex items-center gap-[0.375rem] text-[#1A1A1A]">
                                                    <span className="font-medium">Return:</span>
                                                    <span>{cart.returnDate}</span>
                                                    <span className="text-[#7A7A7A]">({cart.returnTime})</span>
                                                </div>
                                            </td>

                                            <td className="px-[1.25rem] py-[1rem] align-top text-[0.8125rem]">
                                                <p className="text-[#1A1A1A]">
                                                    Class <span className="font-semibold">#{cart.vehicleClassId}</span> · Brand <span className="font-semibold">#{cart.brandId}</span>
                                                </p>
                                                {cart.couponCode && (
                                                    <span className="mt-[0.25rem] inline-flex items-center gap-[0.25rem] rounded bg-[#F4EFF5] px-[0.4375rem] py-[0.125rem] text-[0.6875rem] font-medium text-[#601B59]">
                                                        <Tag size={10} />
                                                        {cart.couponCode}
                                                    </span>
                                                )}
                                            </td>

                                            <td className="whitespace-nowrap px-[1.25rem] py-[1rem] align-top text-[0.8125rem] text-[#7A7A7A]">
                                                {formatDate(cart.createdAt)}
                                            </td>

                                            <td className="px-[1.25rem] py-[1rem] text-right align-top">
                                                <div className="flex items-center justify-end gap-[0.5rem]">
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setSelectedCart(cart);
                                                        }}
                                                        className="rounded-[0.375rem] border border-[#E6E1E8] px-[0.75rem] py-[0.3125rem] text-[0.75rem] font-medium text-[#601B59] transition-colors hover:bg-[#F4EFF5]"
                                                    >
                                                        View
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setSingleToDelete(cart);
                                                        }}
                                                        title="Delete cart"
                                                        className="rounded-[0.375rem] border border-transparent p-[0.375rem] text-[#9A9A9A] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Details Modal */}
            {selectedCart && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-[1.25rem] backdrop-blur-sm"
                    onClick={() => setSelectedCart(null)}
                >
                    <div
                        className="flex max-h-[90vh] w-full max-w-[38rem] flex-col overflow-hidden rounded-[1rem] bg-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <header className="flex items-center justify-between border-b border-[#E6E1E8] px-[1.5rem] py-[1.125rem]">
                            <div>
                                <div className="flex items-center gap-[0.5rem]">
                                    <h3 className="text-[1.125rem] font-semibold text-[#1A1A1A]">
                                        Cart Details
                                    </h3>
                                    {selectedCart.isOccupied ? (
                                        <span className="rounded-full bg-emerald-50 px-[0.5rem] py-[0.125rem] text-[0.6875rem] font-semibold text-emerald-700">
                                            Occupied
                                        </span>
                                    ) : (
                                        <span className="rounded-full bg-gray-100 px-[0.5rem] py-[0.125rem] text-[0.6875rem] font-semibold text-gray-600">
                                            Unoccupied
                                        </span>
                                    )}
                                </div>
                                <p className="text-[0.75rem] text-[#7A7A7A]">
                                    Created on {formatDate(selectedCart.createdAt)}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedCart(null)}
                                className="rounded-[0.5rem] p-[0.375rem] text-[#7A7A7A] transition-colors hover:bg-[#F4EFF5] hover:text-[#1A1A1A]"
                            >
                                <X size={20} />
                            </button>
                        </header>

                        <div className="flex-1 overflow-y-auto p-[1.5rem] space-y-[1.25rem]">
                            {/* Cart ID banner */}
                            <div className="flex items-center justify-between rounded-[0.75rem] bg-[#FAF8FB] p-[1rem]">
                                <div>
                                    <span className="text-[0.6875rem] uppercase tracking-wider text-[#7A7A7A]">Cart UUID</span>
                                    <p className="font-mono text-[0.875rem] font-semibold text-[#1A1A1A]">
                                        {selectedCart.id}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => copyToClipboard(selectedCart.id)}
                                    className="flex items-center gap-[0.25rem] rounded-[0.375rem] border border-[#E6E1E8] bg-white px-[0.625rem] py-[0.3125rem] text-[0.75rem] font-medium text-[#601B59] hover:bg-[#F4EFF5]"
                                >
                                    <Copy size={13} />
                                    {copiedId === selectedCart.id ? "Copied" : "Copy"}
                                </button>
                            </div>

                            {/* Customer Profile */}
                            <div className="rounded-[0.75rem] border border-[#E6E1E8] p-[1rem]">
                                <span className="flex items-center gap-[0.25rem] text-[0.6875rem] font-semibold uppercase tracking-wider text-[#7A7A7A]">
                                    <User size={12} /> Occupancy & Customer Info
                                </span>
                                {selectedCart.isOccupied ? (
                                    <div className="mt-[0.625rem] grid grid-cols-2 gap-[0.75rem]">
                                        <div>
                                            <span className="block text-[0.6875rem] text-[#7A7A7A]">Full Name</span>
                                            <p className="font-medium text-[#1A1A1A]">
                                                {selectedCart.customerName || "Registered User"}
                                            </p>
                                        </div>
                                        <div>
                                            <span className="block text-[0.6875rem] text-[#7A7A7A]">Phone</span>
                                            <p className="font-medium text-[#1A1A1A]">
                                                {selectedCart.customerPhone || "—"}
                                            </p>
                                        </div>
                                    </div>
                                ) : (
                                    <p className="mt-[0.375rem] text-[0.875rem] text-[#7A7A7A]">
                                        This cart is not attached to any registered customer (Guest reservation session).
                                    </p>
                                )}
                            </div>

                            {/* Schedule & Locations */}
                            <div>
                                <span className="text-[0.75rem] font-semibold uppercase tracking-wider text-[#7A7A7A]">
                                    Rental Dates & Locations
                                </span>
                                <div className="mt-[0.5rem] grid grid-cols-2 gap-[0.75rem]">
                                    <div className="rounded-[0.5rem] border border-[#E6E1E8] bg-[#FDFCFD] p-[0.75rem]">
                                        <span className="flex items-center gap-[0.25rem] text-[0.6875rem] font-medium text-[#601B59]">
                                            <Calendar size={12} /> Pick-up
                                        </span>
                                        <p className="mt-[0.25rem] text-[0.9375rem] font-semibold text-[#1A1A1A]">
                                            {selectedCart.pickUpDate}
                                        </p>
                                        <p className="text-[0.75rem] text-[#7A7A7A]">
                                            Time: {selectedCart.pickUpTime} · Location #{selectedCart.pickUpLocation}
                                        </p>
                                    </div>

                                    <div className="rounded-[0.5rem] border border-[#E6E1E8] bg-[#FDFCFD] p-[0.75rem]">
                                        <span className="flex items-center gap-[0.25rem] text-[0.6875rem] font-medium text-[#601B59]">
                                            <CalendarDays size={12} /> Return
                                        </span>
                                        <p className="mt-[0.25rem] text-[0.9375rem] font-semibold text-[#1A1A1A]">
                                            {selectedCart.returnDate}
                                        </p>
                                        <p className="text-[0.75rem] text-[#7A7A7A]">
                                            Time: {selectedCart.returnTime} · Location #{selectedCart.returnLocation}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Vehicle Specs & Discounts */}
                            <div className="grid grid-cols-2 gap-[0.75rem]">
                                <div className="rounded-[0.5rem] border border-[#E6E1E8] p-[0.75rem]">
                                    <span className="text-[0.6875rem] uppercase tracking-wider text-[#7A7A7A]">Vehicle Details</span>
                                    <p className="mt-[0.25rem] text-[0.875rem] font-medium text-[#1A1A1A]">
                                        Brand ID: #{selectedCart.brandId}
                                    </p>
                                    <p className="text-[0.875rem] font-medium text-[#1A1A1A]">
                                        Vehicle Class ID: #{selectedCart.vehicleClassId}
                                    </p>
                                </div>

                                <div className="rounded-[0.5rem] border border-[#E6E1E8] p-[0.75rem]">
                                    <span className="text-[0.6875rem] uppercase tracking-wider text-[#7A7A7A]">Discounts</span>
                                    <p className="mt-[0.25rem] text-[0.875rem] text-[#1A1A1A]">
                                        Coupon: {selectedCart.couponCode ? <strong>{selectedCart.couponCode}</strong> : "None"}
                                    </p>
                                    {selectedCart.manualDiscount && (
                                        <p className="text-[0.8125rem] text-[#7A7A7A]">
                                            Manual: {selectedCart.manualDiscount}
                                            {selectedCart.manualDiscountIsPercentage ? "%" : ""}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Transaction status if present */}
                            {selectedCart.transactionId && (
                                <div className="rounded-[0.5rem] border border-amber-200 bg-amber-50/50 p-[0.75rem]">
                                    <span className="text-[0.6875rem] font-semibold uppercase tracking-wider text-amber-800">
                                        Associated Transaction
                                    </span>
                                    <p className="mt-[0.25rem] text-[0.875rem] font-medium text-[#1A1A1A]">
                                        Amount: {selectedCart.transactionAmount} {selectedCart.transactionCurrency} · Status: <span className="capitalize">{selectedCart.transactionStatus}</span>
                                    </p>
                                </div>
                            )}
                        </div>

                        <footer className="flex items-center justify-between border-t border-[#E6E1E8] bg-[#FAF8FB] px-[1.5rem] py-[1rem]">
                            <button
                                type="button"
                                onClick={() => setSingleToDelete(selectedCart)}
                                className="inline-flex items-center gap-[0.375rem] rounded-[0.5rem] border border-red-200 px-[0.875rem] py-[0.5rem] text-[0.875rem] font-medium text-red-600 transition-colors hover:bg-red-50"
                            >
                                <Trash2 size={16} />
                                Delete Cart
                            </button>
                            <button
                                type="button"
                                onClick={() => setSelectedCart(null)}
                                className="rounded-[0.5rem] border border-[#E6E1E8] bg-white px-[1rem] py-[0.5rem] text-[0.875rem] font-medium text-[#4D4D4D] transition-colors hover:bg-[#F4EFF5]"
                            >
                                Close
                            </button>
                        </footer>
                    </div>
                </div>
            )}

            {/* Single Delete Confirmation Modal */}
            {singleToDelete && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-[1.25rem] backdrop-blur-sm"
                    onClick={() => {
                        if (!isDeleting) {
                            setSingleToDelete(null);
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
                            Delete Unbooked Cart?
                        </h3>
                        <p className="mt-[0.5rem] text-[0.875rem] leading-normal text-[#7A7A7A]">
                            Are you sure you want to permanently delete cart{" "}
                            <strong className="font-mono text-[#1A1A1A]">{singleToDelete.id.slice(0, 8)}...</strong>
                            {singleToDelete.isOccupied
                                ? ` (Occupied by ${singleToDelete.customerName || "User"})`
                                : " (Unoccupied)"}
                            ? This action cannot be undone.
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
                                    setSingleToDelete(null);
                                    setDeleteError(null);
                                }}
                                className="rounded-[0.5rem] border border-[#E6E1E8] bg-white px-[1rem] py-[0.5rem] text-[0.875rem] font-medium text-[#4D4D4D] transition-colors hover:bg-[#F4EFF5] disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={isDeleting}
                                onClick={handleConfirmSingleDelete}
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

            {/* Bulk Delete Confirmation Modal */}
            {showBulkDeleteConfirm && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-[1.25rem] backdrop-blur-sm"
                    onClick={() => {
                        if (!isDeleting) {
                            setShowBulkDeleteConfirm(false);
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
                            Delete {selectedIds.size} Selected Carts?
                        </h3>
                        <p className="mt-[0.5rem] text-[0.875rem] leading-normal text-[#7A7A7A]">
                            Are you sure you want to permanently delete{" "}
                            <strong className="text-[#1A1A1A]">{selectedIds.size} unbooked carts</strong>?
                            Any associated charges will also be deleted. This action cannot be undone.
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
                                    setShowBulkDeleteConfirm(false);
                                    setDeleteError(null);
                                }}
                                className="rounded-[0.5rem] border border-[#E6E1E8] bg-white px-[1rem] py-[0.5rem] text-[0.875rem] font-medium text-[#4D4D4D] transition-colors hover:bg-[#F4EFF5] disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={isDeleting}
                                onClick={handleConfirmBulkDelete}
                                className="inline-flex items-center gap-[0.5rem] rounded-[0.5rem] bg-red-600 px-[1rem] py-[0.5rem] text-[0.875rem] font-medium text-white transition-opacity hover:bg-red-700 disabled:opacity-50"
                            >
                                {isDeleting ? (
                                    <>
                                        <Loader2 size={16} className="animate-spin" />
                                        Deleting...
                                    </>
                                ) : (
                                    `Delete ${selectedIds.size} Carts`
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

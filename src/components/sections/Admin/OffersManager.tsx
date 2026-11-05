'use client';

import { useMemo, useState } from "react";
import {
    Calendar,
    ExternalLink,
    Image as ImageIcon,
    Loader2,
    Plus,
    Search,
    Sparkles,
    Tag,
    Trash2,
    X,
} from "lucide-react";
import { type LocalizedText } from "@/db/schema";
import {
    createOffer,
    deleteOffer,
    type OfferFormData,
    updateOffer,
} from "@/app/[locale]/admin/content-actions";
import {
    type AdminLocale,
    LocalizedDisplayPills,
    LocalizedTextarea,
    LocalizedTextInput,
} from "@/components/sections/Admin/LocalizedFieldInputs";

export type OfferItem = {
    id: string;
    offerTitle: LocalizedText;
    offerDescription: LocalizedText;
    offerEyebrowTag: LocalizedText;
    offerValue: string | null;
    bannerImage: string | null;
    externalLink: string | null;
    featured: boolean | null;
    order: string;
    startDate: Date;
    endDate: Date | null;
    createdAt: Date;
};

const emptyLocalizedText: LocalizedText = {
    en: "",
    fr: "",
    ru: "",
    de: "",
    tr: "",
    zh: "",
    hi: "",
    ja: "",
    it: "",
    pl: "",
};

function toInputDate(date: Date | null | undefined): string {
    if (!date) return "";
    return new Date(date).toISOString().slice(0, 10);
}

export default function OffersManager({ initialOffers }: { initialOffers: OfferItem[] }) {
    const [offersList, setOffersList] = useState<OfferItem[]>(initialOffers);
    const [search, setSearch] = useState("");
    const [previewLocale, setPreviewLocale] = useState<AdminLocale>("en");

    // Modal state
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [editingOffer, setEditingOffer] = useState<OfferItem | null>(null);
    const [offerToDelete, setOfferToDelete] = useState<OfferItem | null>(null);

    // Form fields state
    const [title, setTitle] = useState<LocalizedText>(emptyLocalizedText);
    const [description, setDescription] = useState<LocalizedText>(emptyLocalizedText);
    const [eyebrow, setEyebrow] = useState<LocalizedText>(emptyLocalizedText);
    const [offerValue, setOfferValue] = useState("");
    const [bannerImage, setBannerImage] = useState("");
    const [externalLink, setExternalLink] = useState("");
    const [featured, setFeatured] = useState(false);
    const [order, setOrder] = useState("1");
    const [startDate, setStartDate] = useState(toInputDate(new Date()));
    const [endDate, setEndDate] = useState("");

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [deleteError, setDeleteError] = useState<string | null>(null);

    function openCreate() {
        setTitle(emptyLocalizedText);
        setDescription(emptyLocalizedText);
        setEyebrow(emptyLocalizedText);
        setOfferValue("");
        setBannerImage("");
        setExternalLink("");
        setFeatured(false);
        const nextOrder = (offersList.length + 1).toString();
        setOrder(nextOrder);
        setStartDate(toInputDate(new Date()));
        setEndDate("");
        setFormError(null);
        setEditingOffer(null);
        setIsCreateOpen(true);
    }

    function openEdit(offer: OfferItem) {
        setTitle({ ...emptyLocalizedText, ...offer.offerTitle });
        setDescription({ ...emptyLocalizedText, ...offer.offerDescription });
        setEyebrow({ ...emptyLocalizedText, ...offer.offerEyebrowTag });
        setOfferValue(offer.offerValue ?? "");
        setBannerImage(offer.bannerImage ?? "");
        setExternalLink(offer.externalLink ?? "");
        setFeatured(offer.featured ?? false);
        setOrder(offer.order);
        setStartDate(toInputDate(offer.startDate));
        setEndDate(toInputDate(offer.endDate));
        setFormError(null);
        setEditingOffer(offer);
        setIsCreateOpen(true);
    }

    async function handleFormSubmit(e: React.FormEvent) {
        e.preventDefault();
        setIsSubmitting(true);
        setFormError(null);

        // Validate localized texts have English filled
        if (!title.en.trim() || !eyebrow.en.trim() || !description.en.trim()) {
            setFormError("Please fill in at least the English translations for Title, Eyebrow Tag, and Description.");
            setIsSubmitting(false);
            return;
        }

        const payload: OfferFormData = {
            offerTitle: title,
            offerDescription: description,
            offerEyebrowTag: eyebrow,
            offerValue: offerValue.trim() || null,
            bannerImage: bannerImage.trim() || null,
            externalLink: externalLink.trim() || null,
            featured,
            order: order.trim(),
            startDate: startDate || null,
            endDate: endDate || null,
        };

        try {
            if (editingOffer) {
                const res = await updateOffer(editingOffer.id, payload);
                if (res.success) {
                    setOffersList((prev) =>
                        prev.map((item) =>
                            item.id === editingOffer.id
                                ? {
                                      ...item,
                                      ...payload,
                                      startDate: startDate ? new Date(startDate) : item.startDate,
                                      endDate: endDate ? new Date(endDate) : null,
                                  }
                                : item
                        )
                    );
                    setIsCreateOpen(false);
                } else {
                    setFormError(res.error || "Failed to update offer.");
                }
            } else {
                const res = await createOffer(payload);
                if (res.success) {
                    // Refresh local view
                    const newOffer: OfferItem = {
                        id: crypto.randomUUID(),
                        offerTitle: payload.offerTitle,
                        offerDescription: payload.offerDescription,
                        offerEyebrowTag: payload.offerEyebrowTag,
                        offerValue: payload.offerValue ?? null,
                        bannerImage: payload.bannerImage ?? null,
                        externalLink: payload.externalLink ?? null,
                        featured: payload.featured ?? false,
                        order: payload.order,
                        startDate: startDate ? new Date(startDate) : new Date(),
                        endDate: endDate ? new Date(endDate) : null,
                        createdAt: new Date(),
                    };
                    setOffersList((prev) => [newOffer, ...prev]);
                    setIsCreateOpen(false);
                } else {
                    setFormError(res.error || "Failed to create offer.");
                }
            }
        } catch {
            setFormError("An unexpected error occurred.");
        } finally {
            setIsSubmitting(false);
        }
    }

    async function handleConfirmDelete() {
        if (!offerToDelete) return;
        setIsSubmitting(true);
        setDeleteError(null);

        try {
            const res = await deleteOffer(offerToDelete.id);
            if (res.success) {
                setOffersList((prev) => prev.filter((item) => item.id !== offerToDelete.id));
                setOfferToDelete(null);
            } else {
                setDeleteError(res.error || "Failed to delete offer.");
            }
        } catch {
            setDeleteError("An unexpected error occurred while deleting.");
        } finally {
            setIsSubmitting(false);
        }
    }

    const filteredOffers = useMemo(() => {
        return offersList.filter((offer) => {
            const query = search.toLowerCase();
            return (
                offer.offerTitle[previewLocale]?.toLowerCase().includes(query) ||
                offer.offerTitle.en?.toLowerCase().includes(query) ||
                offer.offerEyebrowTag[previewLocale]?.toLowerCase().includes(query) ||
                (offer.offerValue && offer.offerValue.toLowerCase().includes(query)) ||
                offer.order.includes(query)
            );
        });
    }, [offersList, search, previewLocale]);

    return (
        <div className="flex flex-col gap-[1.25rem]">
            {/* Header controls: Search, Language preview pills & New Offer Button */}
            <div className="flex flex-wrap items-center justify-between gap-[1rem] rounded-[0.75rem] border border-[#E6E1E8] bg-white p-[1rem]">
                <div className="flex flex-1 flex-wrap items-center gap-[0.75rem]">
                    <div className="relative min-w-[16rem] max-w-[20rem] flex-1">
                        <Search
                            size={18}
                            className="absolute left-[0.875rem] top-1/2 -translate-y-1/2 text-[#9A9A9A]"
                        />
                        <input
                            type="text"
                            placeholder="Search offers..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full rounded-[0.5rem] border border-[#E6E1E8] bg-[#FDFCFD] py-[0.5625rem] pl-[2.5rem] pr-[1rem] text-[0.875rem] text-[#1A1A1A] outline-none transition-colors focus:border-[#601B59] focus:bg-white"
                        />
                    </div>

                    <div className="flex items-center gap-[0.5rem]">
                        <span className="text-[0.75rem] font-medium text-[#7A7A7A]">View language:</span>
                        <LocalizedDisplayPills
                            activeLocale={previewLocale}
                            onChange={(l) => setPreviewLocale(l)}
                        />
                    </div>
                </div>

                <button
                    type="button"
                    onClick={openCreate}
                    className="inline-flex items-center gap-[0.5rem] rounded-[0.5rem] bg-[#601B59] px-[1rem] py-[0.5625rem] text-[0.875rem] font-medium text-white transition-opacity hover:opacity-95 shadow-xs"
                >
                    <Plus size={16} />
                    New Offer
                </button>
            </div>

            {/* List */}
            {filteredOffers.length === 0 ? (
                <div className="rounded-[0.75rem] border border-[#E6E1E8] bg-white p-[3rem] text-center">
                    <div className="mx-auto flex h-[3rem] w-[3rem] items-center justify-center rounded-full bg-[#F4EFF5] text-[#601B59]">
                        <Tag size={24} />
                    </div>
                    <h3 className="mt-[1rem] text-[1rem] font-semibold text-[#1A1A1A]">
                        No promotional offers found
                    </h3>
                    <p className="mt-[0.25rem] text-[0.875rem] text-[#7A7A7A]">
                        {search ? "No offers match your search." : "Click 'New Offer' to publish promotions for customers."}
                    </p>
                </div>
            ) : (
                <div className="overflow-hidden rounded-[0.75rem] border border-[#E6E1E8] bg-white shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-[0.875rem]">
                            <thead className="border-b border-[#E6E1E8] bg-[#FAF8FB] text-[0.75rem] font-semibold uppercase tracking-wider text-[#7A7A7A]">
                                <tr>
                                    <th className="px-[1.25rem] py-[0.875rem]">Order</th>
                                    <th className="px-[1.25rem] py-[0.875rem]">Offer Title & Eyebrow</th>
                                    <th className="px-[1.25rem] py-[0.875rem]">Description ({previewLocale.toUpperCase()})</th>
                                    <th className="px-[1.25rem] py-[0.875rem]">Value & Badge</th>
                                    <th className="px-[1.25rem] py-[0.875rem]">Dates</th>
                                    <th className="px-[1.25rem] py-[0.875rem] text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#F0EDF1]">
                                {filteredOffers.map((offer) => (
                                    <tr key={offer.id} className="transition-colors hover:bg-[#FAF8FB]">
                                        <td className="px-[1.25rem] py-[1rem] align-top font-semibold text-[#601B59]">
                                            #{offer.order}
                                        </td>
                                        <td className="max-w-[18rem] px-[1.25rem] py-[1rem] align-top">
                                            <span className="inline-block rounded bg-[#F4EFF5] px-[0.4375rem] py-[0.125rem] text-[0.6875rem] font-semibold text-[#601B59]">
                                                {offer.offerEyebrowTag[previewLocale] || offer.offerEyebrowTag.en}
                                            </span>
                                            <p className="mt-[0.25rem] font-semibold text-[#1A1A1A]">
                                                {offer.offerTitle[previewLocale] || offer.offerTitle.en}
                                            </p>
                                            {offer.featured && (
                                                <span className="mt-[0.25rem] inline-flex items-center gap-[0.25rem] text-[0.6875rem] font-semibold text-amber-700">
                                                    <Sparkles size={11} /> Featured
                                                </span>
                                            )}
                                        </td>
                                        <td className="max-w-[22rem] px-[1.25rem] py-[1rem] align-top">
                                            <p className="line-clamp-2 text-[0.8125rem] text-[#7A7A7A]">
                                                {offer.offerDescription[previewLocale] || offer.offerDescription.en}
                                            </p>
                                        </td>
                                        <td className="px-[1.25rem] py-[1rem] align-top">
                                            {offer.offerValue ? (
                                                <span className="rounded-md bg-emerald-50 px-[0.5rem] py-[0.1875rem] text-[0.75rem] font-semibold text-emerald-700">
                                                    {offer.offerValue}
                                                </span>
                                            ) : (
                                                <span className="text-[0.75rem] text-[#9A9A9A]">—</span>
                                            )}
                                        </td>
                                        <td className="whitespace-nowrap px-[1.25rem] py-[1rem] align-top text-[0.75rem] text-[#7A7A7A]">
                                            <p>From: {toInputDate(offer.startDate)}</p>
                                            <p>{offer.endDate ? `To: ${toInputDate(offer.endDate)}` : "Ongoing"}</p>
                                        </td>
                                        <td className="px-[1.25rem] py-[1rem] text-right align-top">
                                            <div className="flex items-center justify-end gap-[0.5rem]">
                                                <button
                                                    type="button"
                                                    onClick={() => openEdit(offer)}
                                                    className="rounded-[0.375rem] border border-[#E6E1E8] px-[0.75rem] py-[0.3125rem] text-[0.75rem] font-medium text-[#601B59] transition-colors hover:bg-[#F4EFF5]"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setOfferToDelete(offer)}
                                                    title="Delete offer"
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

            {/* Create / Edit Modal */}
            {isCreateOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-[1.25rem] backdrop-blur-sm"
                    onClick={() => {
                        if (!isSubmitting) setIsCreateOpen(false);
                    }}
                >
                    <div
                        className="flex max-h-[92vh] w-full max-w-[42rem] flex-col overflow-hidden rounded-[1rem] bg-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <header className="flex items-center justify-between border-b border-[#E6E1E8] px-[1.5rem] py-[1.125rem]">
                            <div>
                                <h3 className="text-[1.125rem] font-semibold text-[#1A1A1A]">
                                    {editingOffer ? "Edit Promotional Offer" : "Create New Offer"}
                                </h3>
                                <p className="text-[0.75rem] text-[#7A7A7A]">
                                    Enter labels and descriptions across English, French, and Russian.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsCreateOpen(false)}
                                disabled={isSubmitting}
                                className="rounded-[0.5rem] p-[0.375rem] text-[#7A7A7A] transition-colors hover:bg-[#F4EFF5] hover:text-[#1A1A1A]"
                            >
                                <X size={20} />
                            </button>
                        </header>

                        <form onSubmit={handleFormSubmit} className="flex flex-1 flex-col overflow-hidden">
                            <div className="flex-1 overflow-y-auto p-[1.5rem] space-y-[1.25rem]">
                                {formError && (
                                    <div className="rounded-[0.5rem] bg-red-50 p-[0.75rem] text-[0.8125rem] text-red-700">
                                        {formError}
                                    </div>
                                )}

                                {/* Eyebrow Tag */}
                                <LocalizedTextInput
                                    label="Eyebrow Tag (e.g. Special Deal, Limited Time)"
                                    value={eyebrow}
                                    onChange={setEyebrow}
                                    placeholder={{
                                        en: "Limited Offer",
                                        fr: "Offre Limitée",
                                        ru: "Ограниченное предложение",
                                    }}
                                />

                                {/* Offer Title */}
                                <LocalizedTextInput
                                    label="Offer Title"
                                    value={title}
                                    onChange={setTitle}
                                    placeholder={{
                                        en: "Summer Road Trip 15% Off",
                                        fr: "15% de réduction pour l'été",
                                        ru: "Скидка 15% на летние поездки",
                                    }}
                                />

                                {/* Offer Description */}
                                <LocalizedTextarea
                                    label="Offer Description"
                                    value={description}
                                    onChange={setDescription}
                                    rows={2}
                                />

                                {/* Non-localized details */}
                                <div className="grid grid-cols-2 gap-[1rem] rounded-[0.75rem] bg-[#FAF8FB] p-[1rem]">
                                    <div>
                                        <label className="text-[0.8125rem] font-semibold text-[#1A1A1A]">
                                            Offer Value Badge
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="e.g. 15% OFF or $25"
                                            value={offerValue}
                                            onChange={(e) => setOfferValue(e.target.value)}
                                            className="mt-[0.25rem] w-full rounded-[0.5rem] border border-[#E6E1E8] bg-white p-[0.5rem] text-[0.875rem] text-[#1A1A1A] outline-none focus:border-[#601B59]"
                                        />
                                    </div>

                                    <div>
                                        <label className="text-[0.8125rem] font-semibold text-[#1A1A1A]">
                                            Display Order <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="number"
                                            required
                                            min="1"
                                            value={order}
                                            onChange={(e) => setOrder(e.target.value)}
                                            className="mt-[0.25rem] w-full rounded-[0.5rem] border border-[#E6E1E8] bg-white p-[0.5rem] text-[0.875rem] text-[#1A1A1A] outline-none focus:border-[#601B59]"
                                        />
                                    </div>

                                    <div>
                                        <label className="text-[0.8125rem] font-semibold text-[#1A1A1A]">
                                            Start Date
                                        </label>
                                        <input
                                            type="date"
                                            value={startDate}
                                            onChange={(e) => setStartDate(e.target.value)}
                                            className="mt-[0.25rem] w-full rounded-[0.5rem] border border-[#E6E1E8] bg-white p-[0.5rem] text-[0.875rem] text-[#1A1A1A] outline-none focus:border-[#601B59]"
                                        />
                                    </div>

                                    <div>
                                        <label className="text-[0.8125rem] font-semibold text-[#1A1A1A]">
                                            End Date (optional)
                                        </label>
                                        <input
                                            type="date"
                                            value={endDate}
                                            onChange={(e) => setEndDate(e.target.value)}
                                            className="mt-[0.25rem] w-full rounded-[0.5rem] border border-[#E6E1E8] bg-white p-[0.5rem] text-[0.875rem] text-[#1A1A1A] outline-none focus:border-[#601B59]"
                                        />
                                    </div>

                                    <div className="col-span-2">
                                        <label className="text-[0.8125rem] font-semibold text-[#1A1A1A]">
                                            Banner Image URL (optional)
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="https://... or /images/..."
                                            value={bannerImage}
                                            onChange={(e) => setBannerImage(e.target.value)}
                                            className="mt-[0.25rem] w-full rounded-[0.5rem] border border-[#E6E1E8] bg-white p-[0.5rem] text-[0.875rem] text-[#1A1A1A] outline-none focus:border-[#601B59]"
                                        />
                                    </div>

                                    <div className="col-span-2 flex items-center gap-[0.5rem]">
                                        <input
                                            type="checkbox"
                                            id="featured-offer"
                                            checked={featured}
                                            onChange={(e) => setFeatured(e.target.checked)}
                                            className="h-4 w-4 rounded text-[#601B59] focus:ring-[#601B59]"
                                        />
                                        <label htmlFor="featured-offer" className="text-[0.875rem] font-medium text-[#1A1A1A]">
                                            Highlight as Featured Offer on homepage
                                        </label>
                                    </div>
                                </div>
                            </div>

                            <footer className="flex items-center justify-end gap-[0.75rem] border-t border-[#E6E1E8] bg-[#FAF8FB] px-[1.5rem] py-[1rem]">
                                <button
                                    type="button"
                                    onClick={() => setIsCreateOpen(false)}
                                    disabled={isSubmitting}
                                    className="rounded-[0.5rem] border border-[#E6E1E8] bg-white px-[1rem] py-[0.5rem] text-[0.875rem] font-medium text-[#4D4D4D] transition-colors hover:bg-[#F4EFF5] disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="inline-flex items-center gap-[0.5rem] rounded-[0.5rem] bg-[#601B59] px-[1.25rem] py-[0.5rem] text-[0.875rem] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <Loader2 size={16} className="animate-spin" />
                                            Saving...
                                        </>
                                    ) : editingOffer ? (
                                        "Save Changes"
                                    ) : (
                                        "Publish Offer"
                                    )}
                                </button>
                            </footer>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {offerToDelete && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-[1.25rem] backdrop-blur-sm"
                    onClick={() => {
                        if (!isSubmitting) setOfferToDelete(null);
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
                            Delete Offer?
                        </h3>
                        <p className="mt-[0.5rem] text-[0.875rem] leading-normal text-[#7A7A7A]">
                            Are you sure you want to delete the offer{" "}
                            <strong className="text-[#1A1A1A]">{offerToDelete.offerTitle.en}</strong>? This action cannot be undone.
                        </p>

                        {deleteError && (
                            <div className="mt-[0.875rem] rounded-[0.5rem] bg-red-50 p-[0.75rem] text-[0.8125rem] text-red-700">
                                {deleteError}
                            </div>
                        )}

                        <div className="mt-[1.5rem] flex items-center justify-end gap-[0.75rem]">
                            <button
                                type="button"
                                disabled={isSubmitting}
                                onClick={() => setOfferToDelete(null)}
                                className="rounded-[0.5rem] border border-[#E6E1E8] bg-white px-[1rem] py-[0.5rem] text-[0.875rem] font-medium text-[#4D4D4D] transition-colors hover:bg-[#F4EFF5] disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={isSubmitting}
                                onClick={handleConfirmDelete}
                                className="inline-flex items-center gap-[0.5rem] rounded-[0.5rem] bg-red-600 px-[1rem] py-[0.5rem] text-[0.875rem] font-medium text-white transition-opacity hover:bg-red-700 disabled:opacity-50"
                            >
                                {isSubmitting ? (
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

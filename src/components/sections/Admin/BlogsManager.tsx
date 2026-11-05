'use client';

import { useMemo, useState } from "react";
import {
    BookOpen,
    Calendar,
    Eye,
    EyeOff,
    ExternalLink,
    Loader2,
    Plus,
    Search,
    Trash2,
    X,
} from "lucide-react";
import { type LocalizedText } from "@/db/schema";
import {
    type BlogFormData,
    createBlog,
    deleteBlog,
    updateBlog,
} from "@/app/[locale]/admin/content-actions";
import {
    type AdminLocale,
    LocalizedDisplayPills,
    LocalizedTextarea,
    LocalizedTextInput,
} from "@/components/sections/Admin/LocalizedFieldInputs";

export type BlogItem = {
    id: string;
    blogTitle: LocalizedText;
    blogDescription: LocalizedText;
    blogSlug: string;
    blogShortDescription: LocalizedText;
    category: string | null;
    hidden: boolean | null;
    scheduledFor: Date | null;
    bannerImage: string | null;
    ctaLink: string | null;
    ctaButtonText: LocalizedText;
    updatedAt: Date;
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
const defaultCtaButton: LocalizedText = {
    en: "Book a Car",
    fr: "Réserver",
    ru: "Забронировать",
    de: "Auto buchen",
    tr: "Araç Kirala",
    zh: "立即租车",
    hi: "कार बुक करें",
    ja: "車を予約する",
    it: "Prenota un'auto",
    pl: "Zarezerwuj auto",
};

function formatDate(date: Date) {
    return new Date(date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

function toInputDate(date: Date | null | undefined): string {
    if (!date) return "";
    return new Date(date).toISOString().slice(0, 10);
}

function slugify(text: string): string {
    return text
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, "")
        .replace(/[\s_-]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

export default function BlogsManager({ initialBlogs }: { initialBlogs: BlogItem[] }) {
    const [blogsList, setBlogsList] = useState<BlogItem[]>(initialBlogs);
    const [search, setSearch] = useState("");
    const [previewLocale, setPreviewLocale] = useState<AdminLocale>("en");

    // Modal state
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [editingBlog, setEditingBlog] = useState<BlogItem | null>(null);
    const [blogToDelete, setBlogToDelete] = useState<BlogItem | null>(null);

    // Form fields
    const [title, setTitle] = useState<LocalizedText>(emptyLocalizedText);
    const [slug, setSlug] = useState("");
    const [category, setCategory] = useState("");
    const [shortDescription, setShortDescription] = useState<LocalizedText>(emptyLocalizedText);
    const [description, setDescription] = useState<LocalizedText>(emptyLocalizedText);
    const [bannerImage, setBannerImage] = useState("");
    const [ctaLink, setCtaLink] = useState("");
    const [ctaButtonText, setCtaButtonText] = useState<LocalizedText>(defaultCtaButton);
    const [hidden, setHidden] = useState(false);
    const [scheduledFor, setScheduledFor] = useState("");

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [deleteError, setDeleteError] = useState<string | null>(null);

    function openCreate() {
        setTitle(emptyLocalizedText);
        setSlug("");
        setCategory("");
        setShortDescription(emptyLocalizedText);
        setDescription(emptyLocalizedText);
        setBannerImage("");
        setCtaLink("");
        setCtaButtonText(defaultCtaButton);
        setHidden(false);
        setScheduledFor("");
        setFormError(null);
        setEditingBlog(null);
        setIsCreateOpen(true);
    }

    function openEdit(blog: BlogItem) {
        setTitle({ ...emptyLocalizedText, ...blog.blogTitle });
        setSlug(blog.blogSlug);
        setCategory(blog.category ?? "");
        setShortDescription({ ...emptyLocalizedText, ...blog.blogShortDescription });
        setDescription({ ...emptyLocalizedText, ...blog.blogDescription });
        setBannerImage(blog.bannerImage ?? "");
        setCtaLink(blog.ctaLink ?? "");
        setCtaButtonText(blog.ctaButtonText ? { ...defaultCtaButton, ...blog.ctaButtonText } : defaultCtaButton);
        setHidden(blog.hidden ?? false);
        setScheduledFor(toInputDate(blog.scheduledFor));
        setFormError(null);
        setEditingBlog(blog);
        setIsCreateOpen(true);
    }

    function handleTitleChange(newTitle: LocalizedText) {
        setTitle(newTitle);
        // If creating and slug hasn't been manually detached, auto-generate
        if (!editingBlog && (!slug || slug === slugify(title.en))) {
            setSlug(slugify(newTitle.en));
        }
    }

    async function handleFormSubmit(e: React.FormEvent) {
        e.preventDefault();
        setIsSubmitting(true);
        setFormError(null);

        if (!title.en.trim() || !shortDescription.en.trim() || !description.en.trim()) {
            setFormError("Please fill in at least the English translations for Title, Summary, and Article Body.");
            setIsSubmitting(false);
            return;
        }

        const cleanSlug = slug.trim() ? slugify(slug) : slugify(title.en);
        if (!cleanSlug) {
            setFormError("Please provide a valid URL slug.");
            setIsSubmitting(false);
            return;
        }

        const payload: BlogFormData = {
            blogTitle: title,
            blogDescription: description,
            blogSlug: cleanSlug,
            blogShortDescription: shortDescription,
            category: category.trim() || null,
            hidden,
            scheduledFor: scheduledFor ? new Date(scheduledFor).toISOString() : null,
            bannerImage: bannerImage.trim() || null,
            ctaLink: ctaLink.trim() || null,
            ctaButtonText,
        };

        try {
            if (editingBlog) {
                const res = await updateBlog(editingBlog.id, payload);
                if (res.success) {
                    setBlogsList((prev) =>
                        prev.map((item) =>
                            item.id === editingBlog.id
                                ? {
                                      ...item,
                                      ...payload,
                                      scheduledFor: scheduledFor ? new Date(scheduledFor) : null,
                                      updatedAt: new Date(),
                                  }
                                : item
                        )
                    );
                    setIsCreateOpen(false);
                } else {
                    setFormError(res.error || "Failed to update blog.");
                }
            } else {
                const res = await createBlog(payload);
                if (res.success) {
                    const newBlog: BlogItem = {
                        id: crypto.randomUUID(),
                        blogTitle: payload.blogTitle,
                        blogDescription: payload.blogDescription,
                        blogSlug: payload.blogSlug,
                        blogShortDescription: payload.blogShortDescription,
                        category: payload.category ?? null,
                        hidden: payload.hidden ?? false,
                        scheduledFor: scheduledFor ? new Date(scheduledFor) : null,
                        bannerImage: payload.bannerImage ?? null,
                        ctaLink: payload.ctaLink ?? null,
                        ctaButtonText: payload.ctaButtonText,
                        createdAt: new Date(),
                        updatedAt: new Date(),
                    };
                    setBlogsList((prev) => [newBlog, ...prev]);
                    setIsCreateOpen(false);
                } else {
                    setFormError(res.error || "Failed to create blog.");
                }
            }
        } catch {
            setFormError("An unexpected error occurred.");
        } finally {
            setIsSubmitting(false);
        }
    }

    async function handleConfirmDelete() {
        if (!blogToDelete) return;
        setIsSubmitting(true);
        setDeleteError(null);

        try {
            const res = await deleteBlog(blogToDelete.id);
            if (res.success) {
                setBlogsList((prev) => prev.filter((item) => item.id !== blogToDelete.id));
                setBlogToDelete(null);
            } else {
                setDeleteError(res.error || "Failed to delete blog.");
            }
        } catch {
            setDeleteError("An unexpected error occurred while deleting.");
        } finally {
            setIsSubmitting(false);
        }
    }

    const filteredBlogs = useMemo(() => {
        return blogsList.filter((blog) => {
            const query = search.toLowerCase();
            return (
                blog.blogTitle[previewLocale]?.toLowerCase().includes(query) ||
                blog.blogTitle.en?.toLowerCase().includes(query) ||
                blog.blogSlug.toLowerCase().includes(query) ||
                (blog.category && blog.category.toLowerCase().includes(query)) ||
                blog.blogShortDescription[previewLocale]?.toLowerCase().includes(query)
            );
        });
    }, [blogsList, search, previewLocale]);

    return (
        <div className="flex flex-col gap-[1.25rem]">
            {/* Header controls: Search, Language preview pills & New Blog Button */}
            <div className="flex flex-wrap items-center justify-between gap-[1rem] rounded-[0.75rem] border border-[#E6E1E8] bg-white p-[1rem]">
                <div className="flex flex-1 flex-wrap items-center gap-[0.75rem]">
                    <div className="relative min-w-[16rem] max-w-[20rem] flex-1">
                        <Search
                            size={18}
                            className="absolute left-[0.875rem] top-1/2 -translate-y-1/2 text-[#9A9A9A]"
                        />
                        <input
                            type="text"
                            placeholder="Search articles, slugs, categories..."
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
                    New Article
                </button>
            </div>

            {/* List */}
            {filteredBlogs.length === 0 ? (
                <div className="rounded-[0.75rem] border border-[#E6E1E8] bg-white p-[3rem] text-center">
                    <div className="mx-auto flex h-[3rem] w-[3rem] items-center justify-center rounded-full bg-[#F4EFF5] text-[#601B59]">
                        <BookOpen size={24} />
                    </div>
                    <h3 className="mt-[1rem] text-[1rem] font-semibold text-[#1A1A1A]">
                        No blog posts found
                    </h3>
                    <p className="mt-[0.25rem] text-[0.875rem] text-[#7A7A7A]">
                        {search ? "No posts match your search." : "Click 'New Article' to publish news, travel tips, and updates."}
                    </p>
                </div>
            ) : (
                <div className="overflow-hidden rounded-[0.75rem] border border-[#E6E1E8] bg-white shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-[0.875rem]">
                            <thead className="border-b border-[#E6E1E8] bg-[#FAF8FB] text-[0.75rem] font-semibold uppercase tracking-wider text-[#7A7A7A]">
                                <tr>
                                    <th className="px-[1.25rem] py-[0.875rem]">Status</th>
                                    <th className="px-[1.25rem] py-[0.875rem]">Article Title & Slug</th>
                                    <th className="px-[1.25rem] py-[0.875rem]">Summary ({previewLocale.toUpperCase()})</th>
                                    <th className="px-[1.25rem] py-[0.875rem]">Category</th>
                                    <th className="px-[1.25rem] py-[0.875rem]">Date</th>
                                    <th className="px-[1.25rem] py-[0.875rem] text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#F0EDF1]">
                                {filteredBlogs.map((blog) => (
                                    <tr key={blog.id} className="transition-colors hover:bg-[#FAF8FB]">
                                        <td className="px-[1.25rem] py-[1rem] align-top">
                                            {blog.hidden ? (
                                                <span className="inline-flex items-center gap-[0.25rem] rounded-full bg-gray-100 px-[0.5rem] py-[0.125rem] text-[0.6875rem] font-semibold text-gray-600">
                                                    <EyeOff size={11} /> Hidden
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-[0.25rem] rounded-full bg-emerald-50 px-[0.5rem] py-[0.125rem] text-[0.6875rem] font-semibold text-emerald-700">
                                                    <Eye size={11} /> Published
                                                </span>
                                            )}
                                        </td>
                                        <td className="max-w-[20rem] px-[1.25rem] py-[1rem] align-top">
                                            <p className="font-semibold text-[#1A1A1A]">
                                                {blog.blogTitle[previewLocale] || blog.blogTitle.en}
                                            </p>
                                            <p className="mt-[0.125rem] font-mono text-[0.75rem] text-[#601B59]">
                                                /{blog.blogSlug}
                                            </p>
                                        </td>
                                        <td className="max-w-[22rem] px-[1.25rem] py-[1rem] align-top">
                                            <p className="line-clamp-2 text-[0.8125rem] text-[#7A7A7A]">
                                                {blog.blogShortDescription[previewLocale] || blog.blogShortDescription.en}
                                            </p>
                                        </td>
                                        <td className="px-[1.25rem] py-[1rem] align-top">
                                            {blog.category ? (
                                                <span className="rounded bg-[#F4EFF5] px-[0.4375rem] py-[0.125rem] text-[0.6875rem] font-semibold text-[#601B59]">
                                                    {blog.category}
                                                </span>
                                            ) : (
                                                <span className="text-[0.75rem] text-[#9A9A9A]">—</span>
                                            )}
                                        </td>
                                        <td className="whitespace-nowrap px-[1.25rem] py-[1rem] align-top text-[0.75rem] text-[#7A7A7A]">
                                            {formatDate(blog.createdAt)}
                                        </td>
                                        <td className="px-[1.25rem] py-[1rem] text-right align-top">
                                            <div className="flex items-center justify-end gap-[0.5rem]">
                                                <button
                                                    type="button"
                                                    onClick={() => openEdit(blog)}
                                                    className="rounded-[0.375rem] border border-[#E6E1E8] px-[0.75rem] py-[0.3125rem] text-[0.75rem] font-medium text-[#601B59] transition-colors hover:bg-[#F4EFF5]"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setBlogToDelete(blog)}
                                                    title="Delete blog"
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
                        className="flex max-h-[94vh] w-full max-w-[46rem] flex-col overflow-hidden rounded-[1rem] bg-white shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <header className="flex items-center justify-between border-b border-[#E6E1E8] px-[1.5rem] py-[1.125rem]">
                            <div>
                                <h3 className="text-[1.125rem] font-semibold text-[#1A1A1A]">
                                    {editingBlog ? "Edit Blog Article" : "Create Blog Article"}
                                </h3>
                                <p className="text-[0.75rem] text-[#7A7A7A]">
                                    Provide multilingual titles, summaries, and full article content.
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

                                {/* Title */}
                                <LocalizedTextInput
                                    label="Article Title"
                                    value={title}
                                    onChange={handleTitleChange}
                                    placeholder={{
                                        en: "Top 10 Scenic Coastal Drives in Sri Lanka",
                                        fr: "Les 10 plus beaux itinéraires côtiers au Sri Lanka",
                                        ru: "10 лучших живописных прибрежных маршрутов по Шри-Ланке",
                                    }}
                                />

                                {/* Slug and Category */}
                                <div className="grid grid-cols-2 gap-[1rem]">
                                    <div>
                                        <label className="text-[0.8125rem] font-semibold text-[#1A1A1A]">
                                            URL Slug <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={slug}
                                            onChange={(e) => setSlug(slugify(e.target.value))}
                                            placeholder="scenic-coastal-drives"
                                            className="mt-[0.25rem] w-full rounded-[0.5rem] border border-[#E6E1E8] bg-white p-[0.5rem] font-mono text-[0.875rem] text-[#1A1A1A] outline-none focus:border-[#601B59]"
                                        />
                                    </div>

                                    <div>
                                        <label className="text-[0.8125rem] font-semibold text-[#1A1A1A]">
                                            Category
                                        </label>
                                        <input
                                            type="text"
                                            value={category}
                                            onChange={(e) => setCategory(e.target.value)}
                                            placeholder="e.g. Travel Guide, Tips"
                                            className="mt-[0.25rem] w-full rounded-[0.5rem] border border-[#E6E1E8] bg-white p-[0.5rem] text-[0.875rem] text-[#1A1A1A] outline-none focus:border-[#601B59]"
                                        />
                                    </div>
                                </div>

                                {/* Short Description */}
                                <LocalizedTextarea
                                    label="Short Description / Excerpt"
                                    value={shortDescription}
                                    onChange={setShortDescription}
                                    rows={2}
                                />

                                {/* Full Article Content */}
                                <LocalizedTextarea
                                    label="Full Article Body / Content"
                                    value={description}
                                    onChange={setDescription}
                                    rows={5}
                                />

                                {/* Media & CTA section */}
                                <div className="grid grid-cols-2 gap-[1rem] rounded-[0.75rem] bg-[#FAF8FB] p-[1rem]">
                                    <div>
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

                                    <div>
                                        <label className="text-[0.8125rem] font-semibold text-[#1A1A1A]">
                                            Call To Action Link (optional)
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="/reserve or external link"
                                            value={ctaLink}
                                            onChange={(e) => setCtaLink(e.target.value)}
                                            className="mt-[0.25rem] w-full rounded-[0.5rem] border border-[#E6E1E8] bg-white p-[0.5rem] text-[0.875rem] text-[#1A1A1A] outline-none focus:border-[#601B59]"
                                        />
                                    </div>

                                    <div className="col-span-2">
                                        <LocalizedTextInput
                                            label="CTA Button Label"
                                            value={ctaButtonText}
                                            onChange={setCtaButtonText}
                                        />
                                    </div>

                                    <div className="flex items-center gap-[0.5rem]">
                                        <input
                                            type="checkbox"
                                            id="hide-blog"
                                            checked={hidden}
                                            onChange={(e) => setHidden(e.target.checked)}
                                            className="h-4 w-4 rounded text-[#601B59] focus:ring-[#601B59]"
                                        />
                                        <label htmlFor="hide-blog" className="text-[0.875rem] font-medium text-[#1A1A1A]">
                                            Hide / Save as Draft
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
                                    ) : editingBlog ? (
                                        "Save Changes"
                                    ) : (
                                        "Publish Article"
                                    )}
                                </button>
                            </footer>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {blogToDelete && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-[1.25rem] backdrop-blur-sm"
                    onClick={() => {
                        if (!isSubmitting) setBlogToDelete(null);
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
                            Delete Article?
                        </h3>
                        <p className="mt-[0.5rem] text-[0.875rem] leading-normal text-[#7A7A7A]">
                            Are you sure you want to permanently delete the article{" "}
                            <strong className="text-[#1A1A1A]">{blogToDelete.blogTitle.en}</strong>?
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
                                onClick={() => setBlogToDelete(null)}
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

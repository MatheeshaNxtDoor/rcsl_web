'use client';

import { useTranslations } from "next-intl";
import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    UploadCloud,
    FileText,
    Trash2,
    Eye,
    X,
    ShieldCheck,
    CheckCircle2,
    AlertCircle,
    ArrowLeft,
    Check,
    ExternalLink,
    XCircle,
    Clock,
    FileCheck2,
    Info,
} from "lucide-react";
import type { Profile } from '@/components/sections/Account/types';
import type { ApiBookingResponse, ApiUnauthBookingResponse } from "./types";
import LoadingOverlay from '@/components/common/LoadingOverlay';
import Button from '@/components/common/Button';
import WelcomeCard from "../WelcomeCard";
import ProfileNavCard from "../ProfileNavCard";
import SecurityNavCard from "../SecurityNavCard";
import BookingsNavCard from "../BookingsNavCard";
import LogOutNavCard from "../LogOutNavCard";

export type AllowedDocumentType =
    | 'drivers_license_front'
    | 'drivers_license_back'
    | 'international_driving_permit'
    | 'passport_copy'
    | 'photograph';

interface DocumentTypeConfig {
    key: AllowedDocumentType;
    labelKey: string;
}

const DOCUMENT_TYPE_OPTIONS: DocumentTypeConfig[] = [
    { key: 'drivers_license_front', labelKey: 'online_check_in_page.drivers_license_front' },
    { key: 'drivers_license_back', labelKey: 'online_check_in_page.drivers_license_back' },
    { key: 'international_driving_permit', labelKey: 'online_check_in_page.international_driving_permit' },
    { key: 'passport_copy', labelKey: 'online_check_in_page.passport_copy' },
    { key: 'photograph', labelKey: 'online_check_in_page.photograph' },
];

export interface UploadedDoc {
    id: string;
    type: AllowedDocumentType;
    file: File;
    fileName: string;
    fileSize: number;
    previewUrl: string;
    isPdf: boolean;
}

export interface ExistingCheckIn {
    id: string;
    status: string;
    createdAt: string;
}

export interface PreviousDocument {
    id: string;
    documentType: string;
    hqId: string | null;
    publicLink: string | null;
    status: string; // 'pending' | 'approved' | 'rejected'
    rejectedReason: string | null;
    approvedAt: string | null;
    rejectedAt: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface ModalPreviewData {
    id?: string;
    title: string;
    subtitle?: string;
    url: string;
    isPdf: boolean;
}

interface OnlineCheckInClientProps {
    bookingId: string;
}

function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isPdfUrl(url: string | null | undefined): boolean {
    if (!url) return false;
    const cleanUrl = url.toLowerCase().split('?')[0].split('#')[0];
    return cleanUrl.endsWith('.pdf');
}

export default function OnlineCheckIn({ bookingId }: OnlineCheckInClientProps) {
    const t = useTranslations('');
    const router = useRouter();

    const [profile, setProfile] = useState<Profile | null>(null);
    const [userEmail, setUserEmail] = useState('');
    const [error, setError] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    const [bookingData, setBookingData] = useState<ApiBookingResponse | null>(null);
    const [unAuthBookingData, setUnAuthBookingData] = useState<ApiUnauthBookingResponse | null>(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    // Existing check-in data from database
    const [existingCheckIn, setExistingCheckIn] = useState<ExistingCheckIn | null>(null);
    const [previousDocuments, setPreviousDocuments] = useState<PreviousDocument[]>([]);

    // Document upload state
    const [selectedDocType, setSelectedDocType] = useState<AllowedDocumentType | ''>('');
    const [uploadedFiles, setUploadedFiles] = useState<UploadedDoc[]>([]);
    const [uploadError, setUploadError] = useState<string | null>(null);
    const [validationError, setValidationError] = useState<string | null>(null);
    const [modalPreview, setModalPreview] = useState<ModalPreviewData | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSubmitted, setIsSubmitted] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const uploadedFilesRef = useRef<UploadedDoc[]>([]);
    uploadedFilesRef.current = uploadedFiles;

    // Clean up created object URLs on unmount
    useEffect(() => {
        return () => {
            uploadedFilesRef.current.forEach((doc) => {
                URL.revokeObjectURL(doc.previewUrl);
            });
        };
    }, []);

    // Close preview modal on escape key
    useEffect(() => {
        if (!modalPreview) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setModalPreview(null);
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [modalPreview]);

    useEffect(() => {
        let cancelled = false;

        async function load() {
            try {
                const [meResponse, checkInResponse] = await Promise.all([
                    fetch('/api/auth/me'),
                    fetch(`/api/bookings/${bookingId}/check-in`),
                ]);

                const meData = await meResponse.json();

                if (cancelled) return;

                // Load existing check-in data if created before
                if (checkInResponse.ok) {
                    try {
                        const checkInData = await checkInResponse.json();
                        if (checkInData.success && checkInData.exists) {
                            setExistingCheckIn(checkInData.checkIn ?? null);
                            setPreviousDocuments(checkInData.documents ?? []);
                        }
                    } catch (checkInErr) {
                        console.error("Error parsing check-in response:", checkInErr);
                    }
                }

                if (!meResponse.ok) {
                    setIsAuthenticated(false);
                    const [unAuthenticatedBooking] = await Promise.all([
                        fetch(`/api/bookings/unauth/${bookingId}`),
                    ]);

                    const unAuthBooking = await unAuthenticatedBooking.json();

                    if (!unAuthenticatedBooking.ok) {
                        setError(true);
                        return;
                    }

                    setUnAuthBookingData(unAuthBooking.booking ?? null);
                } else {
                    setIsAuthenticated(true);
                    const [authedBooking] = await Promise.all([
                        fetch(`/api/bookings/${bookingId}`),
                    ]);

                    const authBooking = await authedBooking.json();

                    if (!authedBooking.ok) {
                        setError(true);
                        return;
                    }

                    setBookingData(authBooking.booking ?? null);
                }

                setProfile(meData.profile ?? null);
                setUserEmail(meData.user?.email ?? '');

            } catch {
                if (!cancelled) setError(true);
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        }

        load();

        return () => {
            cancelled = true;
        };
    }, [bookingId]);

    // Handle file selection and validation
    const handleProcessFile = (file: File) => {
        if (!selectedDocType) {
            setUploadError(t('online_check_in_page.please_select_type'));
            return;
        }

        const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
        if (file.size > MAX_FILE_SIZE) {
            setUploadError(t('online_check_in_page.file_too_large'));
            return;
        }

        const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
        const isImage = file.type.startsWith('image/') || /\.(jpe?g|png|webp)$/i.test(file.name);

        if (!isPdf && !isImage) {
            setUploadError(t('online_check_in_page.invalid_file_type'));
            return;
        }

        setUploadError(null);
        setValidationError(null);

        const newPreviewUrl = URL.createObjectURL(file);

        setUploadedFiles((prev) => {
            // If document of this type already exists, revoke old URL and replace it
            const existingIndex = prev.findIndex((item) => item.type === selectedDocType);
            if (existingIndex !== -1) {
                URL.revokeObjectURL(prev[existingIndex].previewUrl);
                const updated = [...prev];
                updated[existingIndex] = {
                    id: `${selectedDocType}-${Date.now()}`,
                    type: selectedDocType,
                    file,
                    fileName: file.name,
                    fileSize: file.size,
                    previewUrl: newPreviewUrl,
                    isPdf,
                };
                return updated;
            }

            return [
                ...prev,
                {
                    id: `${selectedDocType}-${Date.now()}`,
                    type: selectedDocType,
                    file,
                    fileName: file.name,
                    fileSize: file.size,
                    previewUrl: newPreviewUrl,
                    isPdf,
                },
            ];
        });

        // Clear input value so same or another file can be selected again
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }

        // Reset selected doc type so user can select their next file
        setSelectedDocType('');
    };

    const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            handleProcessFile(file);
        }
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(false);

        if (!selectedDocType) {
            setUploadError(t('online_check_in_page.please_select_type'));
            return;
        }

        const file = e.dataTransfer.files?.[0];
        if (file) {
            handleProcessFile(file);
        }
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const handleRemoveDocument = (id: string) => {
        setUploadedFiles((prev) => {
            const item = prev.find((f) => f.id === id);
            if (item) {
                URL.revokeObjectURL(item.previewUrl);
            }
            return prev.filter((f) => f.id !== id);
        });

        if (modalPreview && modalPreview.id === id) {
            setModalPreview(null);
        }
    };

    const handleTriggerChooseFile = () => {
        if (!selectedDocType) {
            setUploadError(t('online_check_in_page.please_select_type'));
            const selectEl = document.getElementById('document-type-selector');
            selectEl?.focus();
            return;
        }
        fileInputRef.current?.click();
    };

    // Submit handler - uploads all files to /api/bookings/[booking_id]/check-in
    async function handleFileUpload() {
        if (uploadedFiles.length === 0) {
            setValidationError(t('online_check_in_page.min_document_required'));
            return;
        }

        setIsLoading(true);
        setIsSubmitting(true);
        setValidationError(null);

        try {
            const formData = new FormData();
            uploadedFiles.forEach((doc) => {
                formData.append('files', doc.file);
                formData.append('documentTypes', doc.type);
            });

            const response = await fetch(`/api/bookings/${bookingId}/check-in`, {
                method: 'POST',
                body: formData,
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.error || "Failed to submit documents. Please try again.");
            }

            setIsLoading(false);
            setIsSubmitting(false);

            if (isAuthenticated) {
                router.push(`/account/booking/${bookingId}`);
            } else {
                router.push('/');
            }
        } catch (err: any) {
            console.error("Online check-in upload failed:", err);
            setIsLoading(false);
            setIsSubmitting(false);
            setValidationError(err?.message || "Failed to submit documents. Please try again.");
        }
    }

    const activeBooking = isAuthenticated ? bookingData : unAuthBookingData;
    const vehicleImage = activeBooking?.vehicleImage;
    const vehicleName = activeBooking?.vehicleName
        ? activeBooking.vehicleName.replace(/\s*[\(\[-]?\s*or\s+similar\s*[\)\]]?/gi, '').trim()
        : '';
    const bookingNumber = activeBooking?.bookingNumber;
    const airConditioning = activeBooking?.airConditioning;
    const doors = activeBooking?.doors;
    const seats = activeBooking?.seats;
    const transmission = activeBooking?.transmission;
    const luggageCapacity = activeBooking?.luggageCapacity ?? activeBooking?.bags;

    return (
        <div className="section relative">
            <LoadingOverlay show={isLoading} />
            <div className="content-wrapper relative z-10 flex flex-col lg:flex-row gap-[1.5625rem] py-[2rem] sm:py-[3.125rem] justify-center">
                {isAuthenticated && (
                    <aside className="hidden md:flex w-full shrink-0 flex-col gap-[1.5625rem] lg:w-[18.75rem]">
                        <WelcomeCard profile={profile} userEmail={userEmail} />
                        <div className="hidden lg:flex lg:flex-col gap-[1.5625rem]">
                            <BookingsNavCard />
                            <ProfileNavCard />
                            <SecurityNavCard />
                            <LogOutNavCard />
                        </div>
                    </aside>
                )}

                <div className={`flex flex-col p-4 sm:p-[1.5625rem] border border-[#D9D9D9] rounded-[0.625rem] gap-[1.5625rem] min-w-0 ${isAuthenticated ? "w-full" : "w-full max-w-[63.4375rem]"
                    }`}>
                    <div className="flex flex-col gap-[1.5625rem] w-full">
                        <div className="flex flex-col gap-[1rem]">
                            <div className="relative flex flex-col gap-[0.625rem]">
                                <h4>{vehicleName}</h4>
                                <div className="group relative inline-flex items-center gap-[0.375rem] w-fit cursor-pointer">
                                    <p className="!font-medium !text-[#6B6B6B] group-hover:text-[#333] transition-colors">
                                        {t('reservation_page.vehicles_card.similar')}
                                    </p>
                                    <Info size={15} className="shrink-0 text-[#6B6B6B] group-hover:text-[#601B59] transition-colors" />

                                    {/* Hover Info Tooltip */}
                                    <div className="pointer-events-none opacity-0 invisible group-hover:opacity-100 group-hover:visible group-hover:pointer-events-auto transition-all duration-200 absolute left-0 top-[calc(100%+0.5rem)] z-50 w-[19rem] sm:w-[22rem] rounded-[0.5rem] border border-[#D9D9D9] bg-white p-[1rem] shadow-[0_0.5rem_1.5rem_rgba(0,0,0,0.12)]">
                                        <div className="absolute -top-1.5 left-3 w-3 h-3 bg-white border-t border-l border-[#D9D9D9] rotate-45" />
                                        <p className="relative !text-[0.875rem] !font-semibold !text-[#1f1f1f] mb-[0.375rem]">
                                            {t('reservation_page.vehicles_card.similar_tooltip.title')}
                                        </p>
                                        <p className="relative !text-[0.8125rem] !font-normal !text-[#555] leading-relaxed">
                                            {t('reservation_page.vehicles_card.similar_tooltip.description')}
                                        </p>
                                    </div>
                                </div>
                            </div>
                            <div className="relative flex flex-wrap items-center gap-3 sm:gap-[1.5625rem]">
                                <div className="relative flex max-h-[1.5625rem] flex-row items-center justify-center gap-[0.3125rem]">
                                    <img src="/images/reservation/icons/air_conditioning.png" alt="Air conditioning" className="h-[1rem] object-contain" />
                                    <p className="!text-[0.8125rem]">{airConditioning ? "A/C" : "NO"}</p>
                                </div>
                                <div className="relative flex max-h-[1.5625rem] flex-row items-center justify-center gap-[0.3125rem]">
                                    <img src="/images/reservation/icons/doors.png" alt="Doors" className="h-[1rem] object-contain" />
                                    <p className="!text-[0.8125rem]">{doors ?? 0}</p>
                                </div>
                                <div className="relative flex max-h-[1.5625rem] flex-row items-center justify-center gap-[0.3125rem]">
                                    <img src="/images/reservation/icons/seats.png" alt="Seats" className="h-[1rem] object-contain" />
                                    <p className="!text-[0.8125rem]">{seats ?? 0}</p>
                                </div>
                                <div className="relative flex max-h-[1.5625rem] flex-row items-center justify-center gap-[0.3125rem]">
                                    <img src="/images/reservation/icons/transmission.png" alt="Transmission" className="h-[1rem] object-contain" />
                                    <p className="!text-[0.8125rem]">{transmission === "automatic" ? "AUTO" : "MAN"}</p>
                                </div>
                                <div className="relative flex max-h-[1.5625rem] flex-row items-center justify-center gap-[0.3125rem]">
                                    <img src="/images/reservation/icons/suitcases.png" alt="Luggage capacity" className="h-[1rem] object-contain" />
                                    <p className="!text-[0.8125rem]">{luggageCapacity ?? 0}</p>
                                </div>
                            </div>
                        </div>

                        {vehicleImage && (
                            <div className="w-full flex justify-center rounded-[0.625rem] p-2 sm:p-4">
                                <img
                                    src={vehicleImage}
                                    alt={vehicleName || 'Rental Vehicle'}
                                    className="w-full max-h-[10rem] sm:max-h-[14rem] md:max-h-[16rem] shrink-0 object-contain"
                                />
                            </div>
                        )}

                        {/* Booking Header */}
                        <div className="w-full flex flex-col gap-[0.3125rem] pb-[1rem] border-b border-[#E5E5E5]">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h4>{t('online_check_in_page.check_in')}</h4>
                                {bookingNumber && (
                                    <span className="text-[0.875rem] font-medium px-3 py-1 rounded-full">
                                        #{bookingNumber}
                                    </span>
                                )}
                            </div>
                            <p className="text-[0.875rem] text-[#6B6B6B]">
                                {t('online_check_in_page.description')}
                            </p>
                        </div>

                        {/* Previously Uploaded Documents Section (if check-in already created) */}
                        {existingCheckIn && previousDocuments.length > 0 && (
                            <div className="w-full flex flex-col gap-[1rem] p-[1.25rem] border border-[#E5E5E5] rounded-[0.625rem]">
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E5E5] pb-3">
                                    <div className="flex items-center gap-2">
                                        <FileCheck2 size={20} className="text-[#601B59]" />
                                        <h5 className="text-[1.0625rem] font-semibold text-black">
                                            {t('online_check_in_page.previously_uploaded')}
                                        </h5>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-[0.8125rem] text-[#6B6B6B]">
                                            {t('online_check_in_page.checkin_status')}:
                                        </span>
                                        <span className={`text-[0.75rem] font-semibold px-2.5 py-0.5 rounded-full border capitalize ${existingCheckIn.status === 'approved'
                                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                            : existingCheckIn.status === 'rejected'
                                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                                : 'bg-amber-50 text-amber-700 border-amber-200'
                                            }`}>
                                            {existingCheckIn.status === 'approved'
                                                ? t('online_check_in_page.approved')
                                                : existingCheckIn.status === 'rejected'
                                                    ? t('online_check_in_page.rejected')
                                                    : t('online_check_in_page.pending')}
                                        </span>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {previousDocuments.map((doc) => {
                                        const docConfig = DOCUMENT_TYPE_OPTIONS.find((opt) => opt.key === doc.documentType);
                                        const docLabel = docConfig ? t(docConfig.labelKey) : doc.documentType;
                                        const isPdf = isPdfUrl(doc.publicLink);

                                        // Status styling
                                        const isApproved = doc.status === 'approved';
                                        const isRejected = doc.status === 'rejected';
                                        const isPending = !isApproved && !isRejected;

                                        const statusBg = isApproved
                                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                            : isRejected
                                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                                : 'bg-amber-50 text-amber-700 border-amber-200';

                                        const statusLabel = isApproved
                                            ? t('online_check_in_page.approved')
                                            : isRejected
                                                ? t('online_check_in_page.rejected')
                                                : t('online_check_in_page.pending');

                                        return (
                                            <div
                                                key={doc.id}
                                                className={`flex flex-col justify-between p-3 border rounded-[0.5rem] bg-white transition-all shadow-sm ${isRejected
                                                    ? 'border-rose-200 hover:border-rose-300'
                                                    : isApproved
                                                        ? 'border-emerald-200 hover:border-emerald-300'
                                                        : 'border-[#E5E5E5] hover:border-[#601B59]/40'
                                                    }`}
                                            >
                                                <div className="flex items-start gap-3">
                                                    {/* Thumbnail Preview */}
                                                    <div
                                                        onClick={() => {
                                                            if (doc.publicLink) {
                                                                setModalPreview({
                                                                    id: doc.id,
                                                                    title: docLabel,
                                                                    subtitle: doc.createdAt
                                                                        ? new Date(doc.createdAt).toLocaleDateString('en-GB', {
                                                                            day: 'numeric',
                                                                            month: 'short',
                                                                            year: 'numeric',
                                                                        })
                                                                        : undefined,
                                                                    url: doc.publicLink,
                                                                    isPdf,
                                                                });
                                                            }
                                                        }}
                                                        className="w-16 h-16 rounded-[0.375rem] border border-[#E5E5E5] overflow-hidden bg-[#F9F9F9] shrink-0 cursor-pointer flex items-center justify-center group relative"
                                                        title={t('online_check_in_page.preview_document')}
                                                    >
                                                        {isPdf ? (
                                                            <div className="flex flex-col items-center justify-center w-full h-full bg-red-50 text-red-600">
                                                                <FileText size={24} />
                                                                <span className="text-[0.625rem] font-bold mt-0.5">PDF</span>
                                                            </div>
                                                        ) : doc.publicLink ? (
                                                            <img
                                                                src={doc.publicLink}
                                                                alt={docLabel}
                                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                                            />
                                                        ) : (
                                                            <FileText size={24} className="text-gray-400" />
                                                        )}
                                                        {doc.publicLink && (
                                                            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity">
                                                                <Eye size={18} />
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Document Info */}
                                                    <div className="flex flex-col min-w-0 flex-1">
                                                        <p className="text-[0.9375rem] font-semibold text-black truncate">
                                                            {docLabel}
                                                        </p>

                                                        {/* Status Badge in Colors */}
                                                        <div className="mt-1">
                                                            <span className={`inline-flex items-center gap-1 text-[0.75rem] font-medium px-2 py-0.5 rounded-full border ${statusBg}`}>
                                                                {isApproved && <CheckCircle2 size={12} />}
                                                                {isRejected && <XCircle size={12} />}
                                                                {isPending && <Clock size={12} />}
                                                                <span>{statusLabel}</span>
                                                            </span>
                                                        </div>

                                                        {doc.createdAt && (
                                                            <p className="text-[0.75rem] text-[#8C8C8C] mt-1">
                                                                {new Date(doc.createdAt).toLocaleDateString('en-GB', {
                                                                    day: 'numeric',
                                                                    month: 'short',
                                                                    year: 'numeric',
                                                                })}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* If rejected, show reason */}
                                                {isRejected && doc.rejectedReason && (
                                                    <div className="mt-2.5 p-2.5 bg-rose-50 border border-rose-200 rounded-[0.375rem] text-[0.8125rem] text-rose-900 flex flex-col gap-1">
                                                        <div className="flex items-center gap-1.5 font-semibold text-rose-800">
                                                            <AlertCircle size={14} className="shrink-0 text-rose-600" />
                                                            <span>{t('online_check_in_page.rejection_reason')}:</span>
                                                        </div>
                                                        <p className="text-rose-700 leading-snug pl-5">
                                                            {doc.rejectedReason}
                                                        </p>
                                                    </div>
                                                )}

                                                {/* Action buttons on card */}
                                                <div className="flex items-center justify-end gap-2 mt-3 pt-2 border-t border-[#F0F0F0]">
                                                    {doc.publicLink && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setModalPreview({
                                                                    id: doc.id,
                                                                    title: docLabel,
                                                                    subtitle: doc.createdAt
                                                                        ? new Date(doc.createdAt).toLocaleDateString('en-GB', {
                                                                            day: 'numeric',
                                                                            month: 'short',
                                                                            year: 'numeric',
                                                                        })
                                                                        : undefined,
                                                                    url: doc.publicLink!,
                                                                    isPdf,
                                                                });
                                                            }}
                                                            className="inline-flex items-center gap-1 text-[0.8125rem] text-[#601B59] hover:underline font-medium px-2 py-1"
                                                        >
                                                            <Eye size={14} />
                                                            {t('online_check_in_page.preview_document')}
                                                        </button>
                                                    )}

                                                    {/* If rejected, allow quick re-upload for this doc type */}
                                                    {isRejected && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setSelectedDocType(doc.documentType as AllowedDocumentType);
                                                                fileInputRef.current?.click();
                                                            }}
                                                            className="inline-flex items-center gap-1 text-[0.8125rem] text-rose-700 hover:text-rose-900 font-medium px-2 py-1"
                                                        >
                                                            {t('online_check_in_page.replace_document')}
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* Submission Successful Screen */}
                        {isSubmitted ? (
                            <div className="flex flex-col items-center justify-center p-[2.5rem] bg-emerald-50/60 border border-emerald-200 rounded-[0.625rem] text-center gap-4">
                                <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
                                    <CheckCircle2 size={32} />
                                </div>
                                <div className="flex flex-col gap-1">
                                    <h4 className="text-emerald-950">
                                        {t('online_check_in_page.checkin_submitted_title')}
                                    </h4>
                                    <p className="text-[0.9375rem] text-emerald-800">
                                        {t('online_check_in_page.checkin_submitted_desc')}
                                    </p>
                                </div>

                                <div className="w-full max-w-[28rem] bg-white rounded-[0.5rem] p-4 border border-emerald-100 text-left my-2">
                                    <p className="text-[0.8125rem] font-medium text-gray-500 mb-2">
                                        {t('online_check_in_page.documents_uploaded_count', { count: uploadedFiles.length })}:
                                    </p>
                                    <ul className="flex flex-col gap-2">
                                        {uploadedFiles.map((doc) => (
                                            <li key={doc.id} className="flex items-center justify-between text-[0.875rem]">
                                                <span className="font-medium text-gray-800">
                                                    {t(DOCUMENT_TYPE_OPTIONS.find((opt) => opt.key === doc.type)?.labelKey || '')}
                                                </span>
                                                <span className="text-[0.75rem] text-gray-500">
                                                    {doc.fileName}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
                                    {isAuthenticated ? (
                                        <Link href={`/account/booking/${bookingId}`}>
                                            <Button variant="primary">
                                                {t('online_check_in_page.back_to_booking')}
                                            </Button>
                                        </Link>
                                    ) : (
                                        <Link href="/">
                                            <Button variant="primary">
                                                {t('online_check_in_page.back_to_booking')}
                                            </Button>
                                        </Link>
                                    )}
                                    <Button
                                        variant="secondary"
                                        onClick={() => setIsSubmitted(false)}
                                    >
                                        {t('online_check_in_page.replace_document')} / Add More
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <>
                                {/* Document Upload Section */}
                                <div className="w-full flex flex-col gap-[1.25rem]">
                                    <div className="flex flex-col gap-[0.3125rem]">
                                        <h5>{t('online_check_in_page.upload_docs')}</h5>
                                        <p className="text-[0.8125rem] text-[#6B6B6B]">
                                            {t('online_check_in_page.min_document_required')}
                                        </p>
                                    </div>

                                    {/* Upload Box: Document Type Selector + Drop Zone */}
                                    <div className="flex flex-col gap-[1rem] p-[1.25rem] border border-[#E5E5E5] rounded-[0.625rem]">
                                        {/* Step 1: Document Type Selector */}
                                        <div className="flex flex-col gap-[0.375rem]">
                                            <label htmlFor="document-type-selector" className="text-[0.875rem] font-medium text-black">
                                                {t('online_check_in_page.select_doc_type')} <span className="text-red-500">*</span>
                                            </label>
                                            <select
                                                id="document-type-selector"
                                                value={selectedDocType}
                                                onChange={(e) => {
                                                    setSelectedDocType(e.target.value as AllowedDocumentType | '');
                                                    setUploadError(null);
                                                }}
                                                className="border border-[#D9D9D9] min-h-[2.8125rem] rounded-[0.375rem] px-[1rem] bg-white text-[0.9375rem] cursor-pointer focus:outline-none focus:border-[#601B59] transition-colors"
                                            >
                                                <option value="">-- {t('online_check_in_page.select_doc_type')} --</option>
                                                {DOCUMENT_TYPE_OPTIONS.map((item) => {
                                                    const isLocallyStaged = uploadedFiles.some((f) => f.type === item.key);
                                                    const previousDoc = previousDocuments.find((p) => p.documentType === item.key);

                                                    let badge = '';
                                                    if (isLocallyStaged) {
                                                        badge = `✓ (${t('online_check_in_page.already_added')})`;
                                                    } else if (previousDoc) {
                                                        if (previousDoc.status === 'approved') badge = `✓ (Approved)`;
                                                        else if (previousDoc.status === 'rejected') badge = `⚠ (Rejected - Re-upload required)`;
                                                        else badge = `⏳ (Pending)`;
                                                    }

                                                    return (
                                                        <option key={item.key} value={item.key}>
                                                            {t(item.labelKey)} {badge}
                                                        </option>
                                                    );
                                                })}
                                            </select>
                                        </div>

                                        {/* Hidden File Input */}
                                        <input
                                            ref={fileInputRef}
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp,application/pdf"
                                            onChange={handleFileInputChange}
                                            className="hidden"
                                        />

                                        {/* Step 2: Choose File & Drop Area */}
                                        <div
                                            onDrop={handleDrop}
                                            onDragOver={handleDragOver}
                                            onDragLeave={handleDragLeave}
                                            onClick={handleTriggerChooseFile}
                                            className={`relative flex flex-col items-center justify-center p-[1.875rem] border-2 border-dashed rounded-[0.5rem] bg-white cursor-pointer transition-all duration-200 text-center ${isDragging
                                                ? "border-[#601B59] bg-[#601B59]/5 scale-[0.99]"
                                                : "border-[#D9D9D9] hover:border-[#601B59]/70 hover:bg-neutral-50/80"
                                                }`}
                                        >
                                            <div className="w-12 h-12 rounded-full bg-[#601B59]/10 text-[#601B59] flex items-center justify-center mb-3">
                                                <UploadCloud size={26} />
                                            </div>

                                            <div className="flex flex-col gap-1 items-center">
                                                <p className="text-[0.9375rem] font-medium text-black">
                                                    {t('online_check_in_page.drop_file_here')}
                                                </p>
                                                <p className="text-[0.75rem] text-[#6B6B6B]">
                                                    {t('online_check_in_page.sizes')}
                                                </p>
                                            </div>

                                            <div className="mt-4">
                                                <Button
                                                    variant="secondary"
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleTriggerChooseFile();
                                                    }}
                                                >
                                                    {t('online_check_in_page.choose_file')}
                                                </Button>
                                            </div>
                                        </div>

                                        {/* Error Alert */}
                                        {uploadError && (
                                            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-[0.375rem] text-red-700 text-[0.875rem]">
                                                <AlertCircle size={18} className="shrink-0" />
                                                <span>{uploadError}</span>
                                            </div>
                                        )}
                                    </div>

                                    {/* Previews of Uploaded Files */}
                                    <div className="flex flex-col gap-[0.9375rem] mt-2">
                                        <div className="flex items-center justify-between">
                                            <p className="text-[1rem] font-medium text-black">
                                                {t('online_check_in_page.documents_uploaded_count', { count: uploadedFiles.length })}
                                            </p>
                                            <span className="text-[0.8125rem] text-[#6B6B6B]">
                                                {uploadedFiles.length} of 5 attached
                                            </span>
                                        </div>

                                        {uploadedFiles.length === 0 ? (
                                            <div className="flex flex-col items-center justify-center p-6 border border-dashed border-[#D9D9D9] rounded-[0.5rem] text-center">
                                                <p className="text-[0.875rem] text-[#6B6B6B]">
                                                    {t('online_check_in_page.min_document_required')}
                                                </p>
                                            </div>
                                        ) : (
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                {uploadedFiles.map((doc) => {
                                                    const docConfig = DOCUMENT_TYPE_OPTIONS.find((opt) => opt.key === doc.type);
                                                    const docLabel = docConfig ? t(docConfig.labelKey) : doc.type;

                                                    return (
                                                        <div
                                                            key={doc.id}
                                                            className="flex flex-col justify-between p-3 border border-[#E5E5E5] rounded-[0.5rem] bg-white hover:border-[#601B59]/40 hover:shadow-sm transition-all"
                                                        >
                                                            <div className="flex items-start gap-3">
                                                                {/* Thumbnail Preview */}
                                                                <div
                                                                    onClick={() => {
                                                                        setModalPreview({
                                                                            id: doc.id,
                                                                            title: docLabel,
                                                                            subtitle: `${doc.fileName} • ${formatFileSize(doc.fileSize)}`,
                                                                            url: doc.previewUrl,
                                                                            isPdf: doc.isPdf,
                                                                        });
                                                                    }}
                                                                    className="w-16 h-16 rounded-[0.375rem] border border-[#E5E5E5] overflow-hidden bg-[#F9F9F9] shrink-0 cursor-pointer flex items-center justify-center group relative"
                                                                    title={t('online_check_in_page.preview_document')}
                                                                >
                                                                    {doc.isPdf ? (
                                                                        <div className="flex flex-col items-center justify-center w-full h-full bg-red-50 text-red-600">
                                                                            <FileText size={24} />
                                                                            <span className="text-[0.625rem] font-bold mt-0.5">PDF</span>
                                                                        </div>
                                                                    ) : (
                                                                        <img
                                                                            src={doc.previewUrl}
                                                                            alt={doc.fileName}
                                                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                                                        />
                                                                    )}
                                                                    <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity">
                                                                        <Eye size={18} />
                                                                    </div>
                                                                </div>

                                                                {/* Document Info */}
                                                                <div className="flex flex-col min-w-0 flex-1">
                                                                    <p className="text-[0.9375rem] font-semibold text-black truncate">
                                                                        {docLabel}
                                                                    </p>
                                                                    <p className="text-[0.8125rem] text-[#6B6B6B] truncate" title={doc.fileName}>
                                                                        {doc.fileName}
                                                                    </p>
                                                                    <p className="text-[0.75rem] text-[#8C8C8C]">
                                                                        {formatFileSize(doc.fileSize)}
                                                                    </p>
                                                                    <div className="flex items-center gap-1 text-[0.75rem] text-emerald-600 font-medium mt-1">
                                                                        <Check size={12} strokeWidth={3} />
                                                                        <span>{t('online_check_in_page.ready_to_upload')}</span>
                                                                    </div>
                                                                </div>

                                                                {/* Remove Action */}
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleRemoveDocument(doc.id)}
                                                                    title={t('online_check_in_page.remove_document')}
                                                                    className="p-1.5 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-[0.375rem] transition-colors"
                                                                >
                                                                    <Trash2 size={16} />
                                                                </button>
                                                            </div>

                                                            {/* Action buttons on card */}
                                                            <div className="flex items-center justify-end gap-2 mt-3 pt-2 border-t border-[#F0F0F0]">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        setModalPreview({
                                                                            id: doc.id,
                                                                            title: docLabel,
                                                                            subtitle: `${doc.fileName} • ${formatFileSize(doc.fileSize)}`,
                                                                            url: doc.previewUrl,
                                                                            isPdf: doc.isPdf,
                                                                        });
                                                                    }}
                                                                    className="inline-flex items-center gap-1 text-[0.8125rem] text-[#601B59] hover:underline font-medium px-2 py-1"
                                                                >
                                                                    <Eye size={14} />
                                                                    {t('online_check_in_page.preview_document')}
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        setSelectedDocType(doc.type);
                                                                        fileInputRef.current?.click();
                                                                    }}
                                                                    className="inline-flex items-center gap-1 text-[0.8125rem] text-neutral-600 hover:text-black font-medium px-2 py-1"
                                                                >
                                                                    {t('online_check_in_page.replace_document')}
                                                                </button>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>

                                    {/* Security & Confidentiality Hint */}
                                    <div className="flex items-center gap-2 text-[0.8125rem] text-[#6B6B6B] mt-1">
                                        <ShieldCheck size={16} className="text-[#601B59] shrink-0" />
                                        <span>{t('online_check_in_page.secured')}</span>
                                    </div>

                                    {/* Validation error on submit */}
                                    {validationError && (
                                        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-[0.375rem] text-red-700 text-[0.875rem]">
                                            <AlertCircle size={18} className="shrink-0" />
                                            <span>{validationError}</span>
                                        </div>
                                    )}

                                    {/* Submit Check-In Action */}
                                    <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-[#E5E5E5] mt-2">
                                        {isAuthenticated ? (
                                            <Link href={`/account/booking/${bookingId}`} className="w-full sm:w-auto">
                                                <Button variant="secondary" type="button" className="w-full sm:w-auto">
                                                    <ArrowLeft size={16} className="inline mr-2" />
                                                    {t('online_check_in_page.back_to_booking')}
                                                </Button>
                                            </Link>
                                        ) : (
                                            <div />
                                        )}

                                        <Button
                                            variant="primary"
                                            type="button"
                                            disabled={uploadedFiles.length === 0 || isSubmitting}
                                            onClick={handleFileUpload}
                                            className={`w-full sm:w-auto ${uploadedFiles.length === 0 || isSubmitting
                                                ? "!opacity-50 !cursor-not-allowed"
                                                : ""
                                                }`}
                                        >
                                            {isSubmitting ? (
                                                <span className="flex items-center justify-center gap-2">
                                                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                                    Submitting...
                                                </span>
                                            ) : (
                                                t('online_check_in_page.complete_checkin')
                                            )}
                                        </Button>
                                    </div>
                                </div>

                                {/* Important Notice Box */}
                                <div className="w-full flex flex-col gap-[0.625rem] p-[1.25rem] bg-amber-50/70 border border-amber-200 rounded-[0.625rem] mt-2">
                                    <div className="flex items-center gap-2 text-amber-900 font-semibold text-[0.9375rem]">
                                        <AlertCircle size={18} className="text-amber-700 shrink-0" />
                                        <span>{t('online_check_in_page.important')}</span>
                                    </div>
                                    <p className="text-[0.8125rem] text-amber-900/90 leading-relaxed">
                                        {t('online_check_in_page.notice')}
                                    </p>
                                    <ul className="flex flex-col gap-1.5 my-1 pl-1">
                                        {[
                                            t('online_check_in_page.notice_doc_idp'),
                                            t('online_check_in_page.notice_doc_passport'),
                                            t('online_check_in_page.notice_doc_photograph'),
                                            t('online_check_in_page.notice_doc_license'),
                                        ].map((item, index) => (
                                            <li key={index} className="flex items-center gap-2 text-[0.8125rem] text-amber-950 font-medium">
                                                <Check size={14} className="text-amber-800 shrink-0" strokeWidth={2.5} />
                                                <span>{item}</span>
                                            </li>
                                        ))}
                                    </ul>
                                    <p className="text-[0.8125rem] text-amber-900/90 leading-relaxed font-medium">
                                        {t('online_check_in_page.notice_secondary')}
                                    </p>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>

            {/* Preview Modal for Uploaded / Previous Document */}
            {modalPreview && (
                <div
                    role="dialog"
                    aria-modal="true"
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
                    onClick={() => setModalPreview(null)}
                >
                    <div
                        className="relative w-full max-w-[48rem] max-h-[90vh] bg-white rounded-[0.75rem] shadow-2xl overflow-hidden flex flex-col"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Modal Header */}
                        <div className="flex items-center justify-between p-4 border-b border-[#E5E5E5] bg-[#FAFAFA]">
                            <div className="flex flex-col min-w-0 pr-4">
                                <h5 className="truncate">
                                    {modalPreview.title}
                                </h5>
                                {modalPreview.subtitle && (
                                    <p className="text-[0.8125rem] text-[#6B6B6B] truncate">
                                        {modalPreview.subtitle}
                                    </p>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => setModalPreview(null)}
                                className="p-2 text-gray-500 hover:text-black hover:bg-gray-100 rounded-full transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Modal Body Preview */}
                        <div className="p-4 overflow-auto flex items-center justify-center min-h-[16rem] max-h-[70vh] bg-neutral-100/60">
                            {modalPreview.isPdf ? (
                                <div className="w-full h-[65vh] flex flex-col items-center justify-center bg-white rounded border border-gray-200">
                                    <iframe
                                        src={modalPreview.url}
                                        title={modalPreview.title}
                                        className="w-full h-full rounded"
                                    />
                                    <div className="p-2 w-full flex justify-end bg-gray-50 border-t">
                                        <a
                                            href={modalPreview.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 text-[0.8125rem] text-[#601B59] hover:underline font-medium"
                                        >
                                            <ExternalLink size={14} />
                                            Open PDF in new tab
                                        </a>
                                    </div>
                                </div>
                            ) : (
                                <img
                                    src={modalPreview.url}
                                    alt={modalPreview.title}
                                    className="max-h-[65vh] max-w-full object-contain rounded shadow-sm"
                                />
                            )}
                        </div>

                        {/* Modal Footer */}
                        <div className="flex items-center justify-between p-3 border-t border-[#E5E5E5] bg-white">
                            <a
                                href={modalPreview.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[0.8125rem] text-[#601B59] hover:underline font-medium"
                            >
                                <ExternalLink size={14} />
                                {t('online_check_in_page.view_document')}
                            </a>
                            <Button
                                variant="secondary"
                                type="button"
                                onClick={() => setModalPreview(null)}
                            >
                                Close
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

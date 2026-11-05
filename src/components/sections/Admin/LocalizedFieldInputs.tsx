'use client';

import { type LocalizedText } from "@/db/schema";

export const LOCALES = [
    { key: "en" as const, name: "English", label: "EN", badge: "bg-blue-100 text-blue-800 border-blue-200" },
    { key: "fr" as const, name: "Français", label: "FR", badge: "bg-indigo-100 text-indigo-800 border-indigo-200" },
    { key: "ru" as const, name: "Русский", label: "RU", badge: "bg-rose-100 text-rose-800 border-rose-200" },
    { key: "de" as const, name: "Deutsch", label: "DE", badge: "bg-amber-100 text-amber-800 border-amber-200" },
    { key: "tr" as const, name: "Türkçe", label: "TR", badge: "bg-red-100 text-red-800 border-red-200" },
    { key: "zh" as const, name: "中文", label: "ZH", badge: "bg-orange-100 text-orange-800 border-orange-200" },
    { key: "hi" as const, name: "हिन्दी", label: "HI", badge: "bg-emerald-100 text-emerald-800 border-emerald-200" },
    { key: "ja" as const, name: "日本語", label: "JA", badge: "bg-purple-100 text-purple-800 border-purple-200" },
    { key: "it" as const, name: "Italiano", label: "IT", badge: "bg-teal-100 text-teal-800 border-teal-200" },
    { key: "pl" as const, name: "Polski", label: "PL", badge: "bg-pink-100 text-pink-800 border-pink-200" },
] as const;

export type AdminLocale = (typeof LOCALES)[number]["key"];

export function LocalizedTextInput({
    label,
    description,
    value,
    onChange,
    placeholder,
    required = true,
}: {
    label: string;
    description?: string;
    value: LocalizedText;
    onChange: (val: LocalizedText) => void;
    placeholder?: Partial<LocalizedText>;
    required?: boolean;
}) {
    return (
        <div className="flex flex-col gap-[0.5rem]">
            <div className="flex items-center justify-between flex-wrap gap-1">
                <label className="text-[0.8125rem] font-semibold text-[#1A1A1A]">
                    {label} {required && <span className="text-red-500">*</span>}
                </label>
                <div className="flex items-center gap-[0.25rem] flex-wrap">
                    {LOCALES.map((l) => (
                        <span
                            key={l.key}
                            className={`rounded px-[0.375rem] py-[0.0625rem] text-[0.625rem] font-semibold uppercase ${l.badge}`}
                        >
                            {l.label}
                        </span>
                    ))}
                </div>
            </div>
            {description && (
                <p className="text-[0.75rem] text-[#7A7A7A]">{description}</p>
            )}

            <div className="grid grid-cols-1 gap-[0.625rem]">
                {LOCALES.map((l) => (
                    <div key={l.key} className="relative flex items-center">
                        <span className={`absolute left-[0.625rem] flex h-[1.5rem] w-[1.875rem] items-center justify-center rounded-[0.25rem] text-[0.6875rem] font-bold border shrink-0 ${l.badge}`}>
                            {l.label}
                        </span>
                        <input
                            type="text"
                            required={required && l.key === 'en'}
                            value={value[l.key] ?? ""}
                            onChange={(e) =>
                                onChange({
                                    ...value,
                                    [l.key]: e.target.value,
                                })
                            }
                            placeholder={placeholder?.[l.key] ?? `${label} in ${l.name}...${l.key === 'en' ? '' : ' (optional)'}`}
                            className="w-full rounded-[0.5rem] border border-[#E6E1E8] bg-[#FDFCFD] py-[0.5rem] pl-[2.875rem] pr-[0.875rem] text-[0.875rem] text-[#1A1A1A] outline-none transition-colors focus:border-[#601B59] focus:bg-white"
                        />
                    </div>
                ))}
            </div>
        </div>
    );
}

export function LocalizedTextarea({
    label,
    description,
    value,
    onChange,
    placeholder,
    rows = 3,
    required = true,
}: {
    label: string;
    description?: string;
    value: LocalizedText;
    onChange: (val: LocalizedText) => void;
    placeholder?: Partial<LocalizedText>;
    rows?: number;
    required?: boolean;
}) {
    return (
        <div className="flex flex-col gap-[0.5rem]">
            <div className="flex items-center justify-between flex-wrap gap-1">
                <label className="text-[0.8125rem] font-semibold text-[#1A1A1A]">
                    {label} {required && <span className="text-red-500">*</span>}
                </label>
                <div className="flex items-center gap-[0.25rem] flex-wrap">
                    {LOCALES.map((l) => (
                        <span
                            key={l.key}
                            className={`rounded px-[0.375rem] py-[0.0625rem] text-[0.625rem] font-semibold uppercase ${l.badge}`}
                        >
                            {l.label}
                        </span>
                    ))}
                </div>
            </div>
            {description && (
                <p className="text-[0.75rem] text-[#7A7A7A]">{description}</p>
            )}

            <div className="grid grid-cols-1 gap-[0.625rem]">
                {LOCALES.map((l) => (
                    <div key={l.key} className="flex flex-col gap-[0.25rem]">
                        <div className="flex items-center gap-[0.375rem]">
                            <span className={`inline-block rounded px-[0.375rem] py-[0.0625rem] text-[0.6875rem] font-bold border ${l.badge}`}>
                                {l.label} ({l.name})
                            </span>
                        </div>
                        <textarea
                            required={required && l.key === 'en'}
                            rows={rows}
                            value={value[l.key] ?? ""}
                            onChange={(e) =>
                                onChange({
                                    ...value,
                                    [l.key]: e.target.value,
                                })
                            }
                            placeholder={placeholder?.[l.key] ?? `${label} in ${l.name}...${l.key === 'en' ? '' : ' (optional)'}`}
                            className="w-full rounded-[0.5rem] border border-[#E6E1E8] bg-[#FDFCFD] p-[0.75rem] text-[0.875rem] leading-relaxed text-[#1A1A1A] outline-none transition-colors focus:border-[#601B59] focus:bg-white"
                        />
                    </div>
                ))}
            </div>
        </div>
    );
}

export function LocalizedDisplayPills({
    activeLocale,
    onChange,
}: {
    activeLocale: AdminLocale;
    onChange: (l: AdminLocale) => void;
}) {
    return (
        <div className="inline-flex items-center gap-[0.25rem] rounded-[0.5rem] bg-[#F4EFF5] p-[0.1875rem] overflow-x-auto max-w-full">
            {LOCALES.map((l) => (
                <button
                    key={l.key}
                    type="button"
                    onClick={() => onChange(l.key)}
                    className={`rounded-[0.375rem] px-[0.625rem] py-[0.25rem] text-[0.75rem] font-semibold transition-colors shrink-0 ${
                        activeLocale === l.key
                            ? "bg-[#601B59] text-white shadow-xs"
                            : "text-[#4D4D4D] hover:text-[#1A1A1A]"
                    }`}
                >
                    {l.name} ({l.label})
                </button>
            ))}
        </div>
    );
}

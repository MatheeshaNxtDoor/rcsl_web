'use client';

import { useEffect, useRef, useState } from 'react';
import type { BillingAddress } from '@/components/sections/Account/Profile/types';
import { useTranslations } from 'next-intl';
import { ChevronDown, Search } from 'lucide-react';

import Button from '@/components/common/Button';
import { COUNTRIES, flagUrl } from '@/lib/countries';

type BillingAddressFormProps = {
    address: BillingAddress | null;
};

type FormState = {
    address: string;
    addressSecondary: string;
    city: string;
    state: string;
    zip: string;
    country: string;
    companyName: string;
};

const emptyAddress: FormState = {
    address: '',
    addressSecondary: '',
    city: '',
    state: '',
    zip: '',
    country: '',
    companyName: '',
};

function CountrySelectField({
    label,
    value,
    onChange,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
}) {
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const containerRef = useRef<HTMLDivElement>(null);
    const selectedRef = useRef<HTMLButtonElement>(null);

    const selectedCountry =
        COUNTRIES.find(
            (c) =>
                c.code.toLowerCase() === value.toLowerCase() ||
                c.name.toLowerCase() === value.toLowerCase()
        ) ?? null;

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target as Node)
            ) {
                setIsOpen(false);
            }
        }

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === 'Escape') {
                setIsOpen(false);
            }
        }

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            document.addEventListener('keydown', handleKeyDown);
            setTimeout(() => {
                selectedRef.current?.scrollIntoView({ block: 'nearest' });
            }, 0);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen]);

    const normalizedQuery = searchQuery.trim().toLowerCase();
    const filteredCountries = normalizedQuery
        ? COUNTRIES.filter(
              (c) =>
                  c.name.toLowerCase().includes(normalizedQuery) ||
                  c.code.toLowerCase().includes(normalizedQuery) ||
                  c.dial.includes(normalizedQuery)
          )
        : COUNTRIES;

    return (
        <div ref={containerRef} className="flex flex-col gap-2 relative">
            <label className="text-sm font-medium text-gray-700">
                {label}
            </label>

            <button
                type="button"
                onClick={() => {
                    setIsOpen((prev) => !prev);
                    setSearchQuery('');
                }}
                className="
                    flex w-full items-center justify-between rounded-lg border border-gray-200
                    bg-white px-4 py-3 text-gray-900 text-left
                    outline-none transition-colors hover:border-[#761B6F] focus:border-[#761B6F] cursor-pointer
                "
            >
                {selectedCountry ? (
                    <span className="flex items-center gap-2.5 truncate">
                        <img
                            src={flagUrl(selectedCountry.code, 40)}
                            srcSet={`${flagUrl(selectedCountry.code, 80)} 2x`}
                            alt={selectedCountry.name}
                            className="w-5 h-3.5 object-cover rounded-[0.125rem] shrink-0"
                        />
                        <span className="truncate text-gray-900 font-normal">
                            {selectedCountry.name}
                        </span>
                    </span>
                ) : (
                    <span className="text-gray-400 font-normal">
                        Select Country...
                    </span>
                )}
                <ChevronDown
                    size={18}
                    className={`text-gray-400 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                    }`}
                />
            </button>

            {isOpen && (
                <div
                    className="
                        absolute left-0 right-0 top-full z-40 mt-1.5 max-h-64 overflow-y-auto
                        rounded-lg border border-gray-200 bg-white shadow-xl
                    "
                >
                    <div className="sticky top-0 bg-white p-2.5 border-b border-gray-100 z-10">
                        <div className="relative flex items-center">
                            <Search
                                size={16}
                                className="absolute left-3 text-gray-400 pointer-events-none"
                            />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search country..."
                                className="
                                    w-full rounded-md border border-gray-200 bg-gray-50
                                    pl-9 pr-3 py-2 text-sm text-gray-900 outline-none
                                    focus:border-[#761B6F] focus:bg-white
                                "
                                autoFocus
                            />
                        </div>
                    </div>

                    <div className="py-1">
                        {filteredCountries.length === 0 ? (
                            <p className="px-4 py-3 text-sm text-gray-500 text-center">
                                No countries found
                            </p>
                        ) : (
                            filteredCountries.map((c) => {
                                const isSelected =
                                    selectedCountry?.code === c.code;
                                return (
                                    <button
                                        key={c.code}
                                        ref={isSelected ? selectedRef : undefined}
                                        type="button"
                                        onClick={() => {
                                            onChange(c.code.toLowerCase());
                                            setIsOpen(false);
                                            setSearchQuery('');
                                        }}
                                        className={`
                                            flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm
                                            transition-colors hover:bg-gray-50 cursor-pointer
                                            ${
                                                isSelected
                                                    ? 'bg-purple-50 font-medium text-[#761B6F]'
                                                    : 'text-gray-900'
                                            }
                                        `}
                                    >
                                        <img
                                            src={flagUrl(c.code, 40)}
                                            srcSet={`${flagUrl(c.code, 80)} 2x`}
                                            alt={c.name}
                                            loading="lazy"
                                            className="w-5 h-3.5 object-cover rounded-[0.125rem] shrink-0"
                                        />
                                        <span className="flex-1 truncate">
                                            {c.name}
                                        </span>
                                        <span className="text-xs uppercase text-gray-400 font-mono">
                                            {c.code}
                                        </span>
                                    </button>
                                );
                            })
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

function EditableField({
    label,
    value,
    onChange,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
}) {
    return (
        <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-gray-700">
                {label}
            </label>

            <input
                type="text"
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className="
                    w-full rounded-lg border border-gray-200
                    bg-white px-4 py-3 text-gray-900
                    outline-none transition-colors focus:border-[#761B6F]
                "
            />
        </div>
    );
}

export default function BillingAddressForm({
    address,
}: BillingAddressFormProps) {
    const [form, setForm] = useState<FormState>(emptyAddress);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const t = useTranslations('');

    useEffect(() => {
        if (!address) {
            setForm(emptyAddress);
            return;
        }

        setForm({
            address: address.address ?? '',
            addressSecondary: address.addressSecondary ?? '',
            city: address.city ?? '',
            state: address.state ?? '',
            zip: address.zip ?? '',
            country: address.country ?? '',
            companyName: address.companyName ?? '',
        });
    }, [address]);

    function updateField(field: keyof FormState, value: string) {
        setForm((current) => ({
            ...current,
            [field]: value,
        }));
    }

    async function handleSubmit(
        event: React.FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        setSaving(true);
        setMessage('');
        setError('');

        try {
            const response = await fetch('/api/auth/account/billing-address', {
                method: address ? 'PATCH' : 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    id: address?.id,
                    ...form,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message ?? 'Unable to save billing address'
                );
            }

            setMessage('Billing address updated successfully.');
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'Unable to save billing address'
            );
        } finally {
            setSaving(false);
        }
    }

    return (
        <section className="rounded-[0.625rem] p-4 sm:p-[1.5625rem] w-full border border-[#D9D9D9]">
            <h3 className="mb-6 text-xl font-semibold">
                {t('reservation_page.driver_details.billing_address.title')}
            </h3>

            <form
                onSubmit={handleSubmit}
                className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5"
            >
                <CountrySelectField
                    label={t(
                        'reservation_page.driver_details.billing_address.country'
                    )}
                    value={form.country}
                    onChange={(value) => updateField('country', value)}
                />

                <EditableField
                    label={t(
                        'reservation_page.driver_details.billing_address.Address'
                    )}
                    value={form.address}
                    onChange={(value) => updateField('address', value)}
                />

                <EditableField
                    label={t(
                        'reservation_page.driver_details.billing_address.Address_optional'
                    )}
                    value={form.addressSecondary}
                    onChange={(value) =>
                        updateField('addressSecondary', value)
                    }
                />

                <EditableField
                    label={t(
                        'reservation_page.driver_details.billing_address.city'
                    )}
                    value={form.city}
                    onChange={(value) => updateField('city', value)}
                />

                <EditableField
                    label={t(
                        'reservation_page.driver_details.billing_address.state'
                    )}
                    value={form.state}
                    onChange={(value) => updateField('state', value)}
                />

                <EditableField
                    label={t(
                        'reservation_page.driver_details.billing_address.zip'
                    )}
                    value={form.zip}
                    onChange={(value) => updateField('zip', value)}
                />

                <EditableField
                    label={t(
                        'reservation_page.driver_details.billing_address.company_name'
                    )}
                    value={form.companyName}
                    onChange={(value) => updateField('companyName', value)}
                />

                {message && (
                    <p className="text-sm text-[#1F7A3D] col-span-1 sm:col-span-2">{message}</p>
                )}

                {error && (
                    <p className="text-sm text-[#8B0000] col-span-1 sm:col-span-2">{error}</p>
                )}

                <div className="w-full sm:w-fit col-span-1 sm:col-span-2">
                    <Button
                        variant="primary"
                        type="submit"
                        disabled={saving}
                        className={`w-full sm:w-auto ${
                            saving ? 'cursor-not-allowed opacity-50' : ''
                        }`}
                    >
                        Save Changes
                    </Button>
                </div>
            </form>
        </section>
    );
}

'use client';

import { useEffect, useState } from 'react';
import type { BillingAddress } from '@/components/sections/Account/Profile/types';
import { useTranslations } from 'next-intl';

import Button from '@/components/common/Button';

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
                <EditableField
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

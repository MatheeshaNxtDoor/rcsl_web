'use client';

import { FormEvent, useState } from 'react';
import { useTranslations } from 'next-intl';

import Button from '@/components/common/Button';
import FormSuccessScreen from '@/components/common/FormSuccessScreen';

type QuotationStep = 'rental-needs' | 'contact-info';

type Option = {
  value: string;
  label: string;
};

const INPUT =
  'h-[2.8125rem] w-full min-w-0 rounded-[0.3125rem] border border-[#D9D9D9] bg-white px-[1rem] text-base text-[#333] outline-none focus:border-[#761B6F]';

export default function QuotationForm() {
  const t = useTranslations('');

  const [step, setStep] = useState<QuotationStep>('rental-needs');

  // Step 1 — rental needs
  const [averageRentals, setAverageRentals] = useState('');
  const [averageDuration, setAverageDuration] = useState('');
  const [vehicleTypes, setVehicleTypes] = useState<string[]>([]);
  const [employees, setEmployees] = useState('');

  const [rentalType, setRentalType] = useState('');

  // Step 2 — company info
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [position, setPosition] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<'success' | 'error' | ''>('');
  const [stepError, setStepError] = useState('');

  function toggleVehicleType(value: string) {
    setVehicleTypes((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value]
    );
  }

  const rentalQuestions: {
    key: 'averageRentals' | 'averageDuration' | 'vehicleTypes' | 'employees' | 'rentalType';
    title: string;
    multi?: boolean;
    value: string | string[];
    onSelect: (value: string) => void;
    options: Option[];
  }[] = [
      {
        key: 'averageRentals',
        title: t('request_a_quotation_page.contact_form.first_step.average_number_of_rentals.title'),
        value: averageRentals,
        onSelect: setAverageRentals,
        options: [
          { value: '1_to_4', label: t('request_a_quotation_page.contact_form.first_step.average_number_of_rentals.answer_one') },
          { value: '5_to_10', label: t('request_a_quotation_page.contact_form.first_step.average_number_of_rentals.answer_two') },
          { value: '10_plus', label: t('request_a_quotation_page.contact_form.first_step.average_number_of_rentals.answer_three') },
        ],
      },
      {
        key: 'averageDuration',
        title: t('request_a_quotation_page.contact_form.first_step.average_rental_duration.title'),
        value: averageDuration,
        onSelect: setAverageDuration,
        options: [
          { value: '1_to_4', label: t('request_a_quotation_page.contact_form.first_step.average_rental_duration.answer_one') },
          { value: '5_to_27', label: t('request_a_quotation_page.contact_form.first_step.average_rental_duration.answer_two') },
          { value: '28_plus', label: t('request_a_quotation_page.contact_form.first_step.average_rental_duration.answer_three') },
        ],
      },
      {
        key: 'vehicleTypes',
        title: t('request_a_quotation_page.contact_form.first_step.what_type_of_vehicles.title'),
        multi: true,
        value: vehicleTypes,
        onSelect: toggleVehicleType,
        options: [
          { value: 'city_cars', label: t('request_a_quotation_page.contact_form.first_step.what_type_of_vehicles.city_cars') },
          { value: 'suv', label: t('request_a_quotation_page.contact_form.first_step.what_type_of_vehicles.suv') },
          { value: 'premium', label: t('request_a_quotation_page.contact_form.first_step.what_type_of_vehicles.premium') },
          { value: 'vans', label: t('request_a_quotation_page.contact_form.first_step.what_type_of_vehicles.vans') },
          { value: 'other', label: t('request_a_quotation_page.contact_form.first_step.what_type_of_vehicles.other') },
        ],
      },
      {
        key: 'employees',
        title: t('request_a_quotation_page.contact_form.first_step.how_many_employees.title'),
        value: employees,
        onSelect: setEmployees,
        options: [
          { value: '1_to_20', label: t('request_a_quotation_page.contact_form.first_step.how_many_employees.answer_one') },
          { value: '20_to_50', label: t('request_a_quotation_page.contact_form.first_step.how_many_employees.answer_two') },
          { value: '50_plus', label: t('request_a_quotation_page.contact_form.first_step.how_many_employees.answer_three') },
        ],
      },
      {
        key: 'rentalType',
        title: t('request_a_quotation_page.contact_form.first_step.rental_types.title'),
        value: rentalType,
        onSelect: setRentalType,
        options: [
          { value: 'with_driver', label: t('request_a_quotation_page.contact_form.first_step.rental_types.with_driver') },
          { value: 'without_driver', label: t('request_a_quotation_page.contact_form.first_step.rental_types.without_driver') },
        ],
      }
    ];

  function handleContinue() {
    if (
      !averageRentals ||
      !averageDuration ||
      vehicleTypes.length === 0 ||
      !employees ||
      !rentalType
    ) {
      setStepError(t('request_a_quotation_page.contact_form.answer_all'));
      return;
    }

    setStepError('');
    setStep('contact-info');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setFeedback('');
    setSubmitting(true);

    try {
      const response = await fetch('/api/contact/quote', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fullName,
          email,
          companyName,
          position,
          phone,
          message,
          averageRentals,
          averageDuration,
          vehicleTypes,
          employees,
          rentalType,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Quotation request failed');
      }

      setFeedback('success');
      setFullName('');
      setEmail('');
      setCompanyName('');
      setPosition('');
      setPhone('');
      setMessage('');
      setAverageRentals('');
      setAverageDuration('');
      setVehicleTypes([]);
      setEmployees('');
      setRentalType('');
      setStep('rental-needs');
    } catch (error) {
      console.error('Quotation form submit failed:', error);
      setFeedback('error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex w-full max-w-[54rem] flex-col gap-4 sm:gap-[1.5625rem] rounded-[0.625rem] border border-[#D9D9D9] p-4 sm:p-[1.5625rem] bg-white">
      {/* Step indicator */}
      <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 sm:gap-[0.9375rem]">
        {(['rental-needs', 'contact-info'] as const).map((item, index) => {
          const isActive = step === item;
          const stepNumber = index + 1;

          return (
            <div key={item} className="flex items-center gap-[0.625rem]">
              {index > 0 && <div className="hidden sm:block h-[1px] w-[2rem] md:w-[3.125rem] bg-[#D9D9D9]" />}

              <div
                className={`flex h-[1.5625rem] w-[1.5625rem] shrink-0 items-center justify-center rounded-full !text-[0.85rem] !font-medium ${isActive ? 'bg-[#761B6F] text-white' : 'border border-[#D9D9D9] text-[#666]'
                  }`}
              >
                {stepNumber}
              </div>

              <p className={`!text-[0.875rem] sm:!text-[0.95rem] ${isActive ? '!font-medium text-black' : 'text-[#666]'}`}>
                {index === 0
                  ? t('request_a_quotation_page.contact_form.first_step.title')
                  : t('request_a_quotation_page.contact_form.second_step.title')}
              </p>
            </div>
          );
        })}
      </div>

      <div className="h-[1px] w-full bg-[#D9D9D9]" />

      {feedback === 'success' ? (
        <FormSuccessScreen
          title={t('request_a_quotation_page.contact_form.received_title')}
          description={t('request_a_quotation_page.contact_form.success_message')}
          buttonText={t('request_a_quotation_page.contact_form.send_another')}
          onReset={() => setFeedback('')}
        />
      ) : (
        <>
          {step === 'rental-needs' && (
            <div className="flex flex-col gap-[1.5625rem]">
              {rentalQuestions.map((question) => (
                <div key={question.key} className="flex flex-col gap-[0.625rem]">
                  <p className="!text-[0.95rem] !font-medium">
                    {question.title}
                    {question.multi && (
                      <span className="!font-normal text-[#6B6B6B]">
                        {' '}
                        ({t('request_a_quotation_page.contact_form.select_many')})
                      </span>
                    )}
                  </p>

                  <div className={`grid gap-[1px] bg-[#D9D9D9] border border-[#D9D9D9] rounded-[0.3125rem] overflow-hidden ${question.options.length > 3
                    ? 'grid-cols-2 sm:grid-cols-5'
                    : 'grid-cols-3'
                    }`}>
                    {question.options.map((option) => {
                      const isSelected = question.multi
                        ? (question.value as string[]).includes(option.value)
                        : question.value === option.value;

                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => question.onSelect(option.value)}
                          className={`w-full px-2 sm:px-[0.625rem] py-2.5 sm:py-[0.75rem] text-xs sm:text-[0.9rem] transition-colors text-center ${isSelected
                            ? 'bg-[#F4E8F3] !font-medium text-[#761B6F]'
                            : 'bg-white text-[#333] hover:bg-[#FAF7FA]'
                            }`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              {stepError && (
                <p className="!text-[0.85rem] text-[#8B0000]">{stepError}</p>
              )}

              <Button
                variant="primary"
                type="button"
                onClick={handleContinue}
                className="w-full"
              >
                {t('request_a_quotation_page.contact_form.first_step.cta_button')}
              </Button>
            </div>
          )}

          {step === 'contact-info' && (
            <form onSubmit={handleSubmit} className="flex flex-col gap-[1.5625rem]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-[1.25rem]">
                <label className="flex flex-col gap-[0.3125rem]">
                  <span className="!text-[0.9rem] !font-medium">{t('common.full_name')}</span>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    autoComplete="name"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    className={INPUT}
                  />
                </label>

                <label className="flex flex-col gap-[0.3125rem]">
                  <span className="!text-[0.9rem] !font-medium">{t('common.email')}</span>
                  <input
                    type="email"
                    required
                    maxLength={100}
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className={INPUT}
                  />
                </label>

                <label className="flex flex-col gap-[0.3125rem]">
                  <span className="!text-[0.9rem] !font-medium">
                    {t('request_a_quotation_page.contact_form.second_step.company_name')}
                  </span>
                  <input
                    type="text"
                    maxLength={100}
                    autoComplete="organization"
                    value={companyName}
                    onChange={(event) => setCompanyName(event.target.value)}
                    className={INPUT}
                  />
                </label>

                <label className="flex flex-col gap-[0.3125rem]">
                  <span className="!text-[0.9rem] !font-medium">
                    {t('request_a_quotation_page.contact_form.second_step.position')}
                  </span>
                  <input
                    type="text"
                    maxLength={100}
                    autoComplete="organization-title"
                    value={position}
                    onChange={(event) => setPosition(event.target.value)}
                    className={INPUT}
                  />
                </label>
              </div>

              <label className="flex flex-col gap-[0.3125rem]">
                <span className="!text-[0.9rem] !font-medium">
                  {t('request_a_quotation_page.contact_form.second_step.business_phone_number')}
                </span>
                <input
                  type="tel"
                  maxLength={20}
                  autoComplete="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  className={INPUT}
                />
              </label>

              <label className="flex flex-col gap-[0.3125rem]">
                <span className="!text-[0.9rem] !font-medium">{t('common.message')}</span>
                <textarea
                  required
                  minLength={10}
                  maxLength={5000}
                  rows={6}
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  className="min-h-[10rem] max-h-[20rem] rounded-[0.3125rem] border border-[#D9D9D9] bg-white p-[1rem] text-base text-[#333] outline-none focus:border-[#761B6F]"
                />
              </label>

              <div className="flex flex-col gap-[0.625rem]">
                <Button
                  variant="primary"
                  type="submit"
                  disabled={submitting}
                  className={`w-full ${submitting ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {submitting ? t('common.please_wait') : t('common.cta_send_message')}
                </Button>

                {feedback === 'error' && (
                  <p className="!text-[0.95rem] text-[#8B0000] text-center">
                    {t('request_a_quotation_page.contact_form.error_message')}
                  </p>
                )}
              </div>
            </form>
          )}
        </>
      )}
    </div>
  );
}

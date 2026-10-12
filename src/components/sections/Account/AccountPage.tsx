'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import {
  CalendarDays,
  Clock,
  MapPin,
  Settings,
  UserRound,
} from 'lucide-react';

import Button from '@/components/common/Button';
import LoadingOverlay from '@/components/common/LoadingOverlay';

type BookingEntry = {
  id: string;
  bookingNumber: string | null;
  status: string;
  vehicleName: string | null;
  vehicleImage: string | null;
  pickUpLocation: string | null;
  pickUpDate: string;
  pickUpTime: string;
  returnDate: string;
  returnTime: string;
  publicLink: string | null;
};

type Profile = {
  firstName: string;
  lastName: string;
  hq_id: string | null;
};

// "2026-10-01" -> "1 Oct 26". Parsed by hand so timezone never shifts the day.
function formatDate(date: string) {
  const [year, month, day] = date.slice(0, 10).split('-').map(Number);

  if (!year || !month || !day) return date;

  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: '2-digit',
  });
}

export default function AccountPage() {
  const t = useTranslations('');

  const [profile, setProfile] = useState<Profile | null>(null);
  const [userEmail, setUserEmail] = useState('');
  const [bookingList, setBookingList] = useState<BookingEntry[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [meResponse, bookingsResponse] = await Promise.all([
          fetch('/api/auth/me'),
          fetch('/api/bookings'),
        ]);

        const meData = await meResponse.json();
        const bookingsData = await bookingsResponse.json();

        if (cancelled) return;

        if (!meResponse.ok || !bookingsResponse.ok) {
          setError(true);
          return;
        }

        setProfile(meData.profile ?? null);
        setUserEmail(meData.user?.email ?? '');
        setBookingList(bookingsData.bookings ?? []);
      } catch {
        if (!cancelled) setError(true);
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, []);

  const isLoading = bookingList === null && !error;

  const statusLabel = (status: string) => {
    const key = `account_page.status.${status.toLowerCase()}`;
    return t.has(key) ? t(key) : status;
  };

  return (
    <div className="section relative">
      <LoadingOverlay show={isLoading} />

      <div className="content-wrapper relative z-10 flex flex-col gap-[1.5625rem] py-[3.125rem] lg:flex-row">
        {/* ------------------------------ Sidebar ------------------------------ */}
        <aside className="flex w-full shrink-0 flex-col gap-[1.5625rem] lg:w-[18.75rem]">
          {/* Welcome card */}
          <div className="flex flex-col gap-[0.9375rem] rounded-[0.625rem] border border-[#D9D9D9] p-[1.5625rem]">
            <div>
              <h4>{t('account_page.welcome_back')}</h4>
              <h4>{profile?.firstName ?? userEmail}</h4>
            </div>

            {profile?.hq_id && (
              <p className="!text-[0.85rem] text-[#6B6B6B]">
                {t('account_page.driver_id', { id: profile.hq_id })}
              </p>
            )}

            <Link href="/reserve" className="w-full">
              <Button variant="primary" type="button" className="w-full">
                {t('account_page.book_a_new_car')}
              </Button>
            </Link>
          </div>

          {/* Profile nav card */}
          <Link
            href="/account/profile"
            className="flex items-start gap-[0.9375rem] rounded-[0.625rem] border border-[#D9D9D9] p-[1.25rem] transition-colors hover:border-[#761B6F]/60"
          >
            <UserRound size={28} strokeWidth={1.5} className="shrink-0" />
            <div className="flex flex-col gap-[0.3125rem]">
              <p className="!font-medium">
                {t('account_page.profile_card.title')}
              </p>
              <p className="!text-[0.8125rem] text-[#6B6B6B]">
                {t('account_page.profile_card.description')}
              </p>
            </div>
          </Link>

          {/* Security nav card */}
          <Link
            href="/account/settings"
            className="flex items-start gap-[0.9375rem] rounded-[0.625rem] border border-[#D9D9D9] p-[1.25rem] transition-colors hover:border-[#761B6F]/60"
          >
            <Settings size={28} strokeWidth={1.5} className="shrink-0" />
            <div className="flex flex-col gap-[0.3125rem]">
              <p className="!font-medium">
                {t('account_page.security_card.title')}
              </p>
              <p className="!text-[0.8125rem] text-[#6B6B6B]">
                {t('account_page.security_card.description')}
              </p>
            </div>
          </Link>
        </aside>

        {/* ---------------------------- Past bookings ---------------------------- */}
        <section className="flex-1 rounded-[0.625rem] border border-[#D9D9D9] p-[1.5625rem]">
          <h3>{t('account_page.past_bookings.title')}</h3>
          <p className="mt-[0.3125rem] !text-[0.95rem] text-[#6B6B6B] mb-[1.5625rem]">
            {t('account_page.past_bookings.subtitle')}
          </p>

          {error ? (
            <p className="mt-[2.5rem] text-[#6B6B6B]">
              {t('account_page.error')}
            </p>
          ) : bookingList && bookingList.length === 0 ? (
            <p className="mt-[2.5rem] text-[#6B6B6B]">
              {t('account_page.empty')}
            </p>
          ) : (
            <div className="flex flex-col">
              {bookingList?.map((booking) => (
                <article
                  key={booking.id}
                  className="flex items-center justify-between gap-[1.5625rem] border-b border-[#EBEBEB] py-[1.5625rem] last:border-b-0"
                >
                  {/* Booking details */}
                  <div className="flex flex-col gap-[0.5rem]">
                    <h5>{booking.vehicleName ?? t('account_page.vehicle_fallback')}</h5>

                    {booking.pickUpLocation && (
                      <div className="flex items-center gap-[0.625rem]">
                        <MapPin size={16} className="shrink-0 text-[#6B6B6B]" />
                        <p className="!text-[0.9rem] text-[#333]">
                          {booking.pickUpLocation}
                        </p>
                      </div>
                    )}

                    <div className="flex items-center gap-[0.625rem]">
                      <CalendarDays size={16} className="shrink-0 text-[#6B6B6B]" />
                      <p className="!text-[0.9rem] text-[#333]">
                        {formatDate(booking.pickUpDate)}
                        {'  →  '}
                        {formatDate(booking.returnDate)}
                      </p>
                    </div>

                    <div className="flex items-center gap-[0.625rem]">
                      <Clock size={16} className="shrink-0 text-[#6B6B6B]" />
                      <p className="!text-[0.9rem] text-[#333]">
                        {booking.pickUpTime.slice(0, 5)}
                        {'  →  '}
                        {booking.returnTime.slice(0, 5)}
                      </p>
                    </div>

                    <p className="!font-semibold">{statusLabel(booking.status)}</p>

                    {booking.publicLink && (
                      <Link
                        href={booking.publicLink}
                        target="_blank"
                        className="mt-[0.625rem] w-fit"
                      >
                        <Button variant="secondary" type="button">
                          {t('account_page.manage_booking')}
                        </Button>
                      </Link>
                    )}
                  </div>

                  {/* Vehicle image */}
                  {booking.vehicleImage && (
                    <img
                      src={booking.vehicleImage}
                      alt={booking.vehicleName ?? ''}
                      className="hidden w-[16rem] shrink-0 object-contain sm:block"
                    />
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

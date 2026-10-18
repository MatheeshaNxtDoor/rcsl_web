'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { CalendarDays, Clock, MapPin } from 'lucide-react';

import Button from '@/components/common/Button';
import LoadingOverlay from '@/components/common/LoadingOverlay';
import type { Profile } from './types';
import WelcomeCard from './WelcomeCard';
import ProfileNavCard from './ProfileNavCard';
import SecurityNavCard from './SecurityNavCard';

type BookingEntry = {
  id: string;
  bookingNumber: string | null;
  status: string;
  checkInStatus: string | null;
  vehicleName: string | null;
  vehicleImage: string | null;
  pickUpLocation: string | null;
  returnLocation: string | null;
  pickUpDate: string;
  pickUpTime: string;
  returnDate: string;
  returnTime: string;
  publicLink: string | null;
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

  // HQ statuses: "open" = upcoming, "rental" = on the road (in progress).
  // Everything else lands in Past Bookings.
  const onTheRoadBookings =
    bookingList?.filter(
      (booking) => booking.status.toLowerCase() === 'rental'
    ) ?? [];

  const upcomingBookings =
    bookingList
      ?.filter((booking) => booking.status.toLowerCase() === 'open')
      .sort((a, b) => a.pickUpDate.localeCompare(b.pickUpDate)) ?? [];

  const pastBookings =
    bookingList?.filter((booking) => {
      const status = booking.status.toLowerCase();
      return status !== 'rental' && status !== 'open';
    }) ?? [];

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
          <WelcomeCard profile={profile} userEmail={userEmail} />
          <ProfileNavCard />
          <SecurityNavCard />
        </aside>

        {/* ------------------- On the road / upcoming / past ------------------- */}
        <div className="flex flex-1 flex-col gap-[1.5625rem]">
          {/* On the road — HQ status "rental" (rental in progress) */}
          {onTheRoadBookings.length > 0 && (
            <section className="rounded-[0.625rem] border border-[#D9D9D9] p-[1.5625rem]">
              <h3>{t('account_page.on_the_road.title')}</h3>
              <p className="mt-[0.3125rem] !text-[0.95rem] text-[#6B6B6B] mb-[1.5625rem]">
                {t('account_page.on_the_road.subtitle')}
              </p>

              <div className="flex flex-col gap-[1.5625rem]">
                {onTheRoadBookings.map((booking) => (
                  <article
                    key={booking.id}
                    className="flex items-center justify-between gap-[1.5625rem] rounded-[0.625rem] border border-[#D9D9D9] p-[1.5625rem]"
                  >
                    {/* Return details */}
                    <div className="flex flex-col gap-[0.5rem]">
                      <h5>{booking.vehicleName ?? t('account_page.vehicle_fallback')}</h5>

                      {booking.returnLocation && (
                        <div className="flex items-center gap-[0.625rem]">
                          <MapPin size={16} className="shrink-0 text-[#6B6B6B]" />
                          <p className="!text-[0.9rem] text-[#333]">
                            {t('account_page.return_to', {
                              location: booking.returnLocation,
                            })}
                          </p>
                        </div>
                      )}

                      <div className="flex items-center gap-[0.625rem]">
                        <CalendarDays size={16} className="shrink-0 text-[#6B6B6B]" />
                        <p className="!text-[0.9rem] text-[#333]">
                          {t('account_page.date_at_time', {
                            date: formatDate(booking.returnDate),
                            time: booking.returnTime.slice(0, 5),
                          })}
                        </p>
                      </div>

                      <div className="mt-[0.625rem] w-fit">
                        <Link href={`/account/booking/${booking.id}`}>
                          <Button variant="secondary" type="button">
                            {t('account_page.manage_booking')}
                          </Button>
                        </Link>
                      </div>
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
            </section>
          )}

          {/* Upcoming bookings — HQ status "open" */}
          {upcomingBookings.length > 0 && (
            <section className="rounded-[0.625rem] border border-[#D9D9D9] p-[1.5625rem]">
              <h3>{t('account_page.upcoming_bookings.title')}</h3>
              <p className="mt-[0.3125rem] !text-[0.95rem] text-[#6B6B6B] mb-[1.5625rem]">
                {t('account_page.upcoming_bookings.subtitle')}
              </p>

              <div className="flex flex-col gap-[1.5625rem]">
                {upcomingBookings.map((booking) => (
                  <article
                    key={booking.id}
                    className="flex items-center justify-between gap-[1.5625rem] rounded-[0.625rem] border border-[#D9D9D9] p-[1.5625rem]"
                  >
                    {/* Pick-up details */}
                    <div className="flex flex-col gap-[0.5rem]">
                      <h5>{booking.vehicleName ?? t('account_page.vehicle_fallback')}</h5>

                      {booking.pickUpLocation && (
                        <div className="flex items-center gap-[0.625rem]">
                          <MapPin size={16} className="shrink-0 text-[#6B6B6B]" />
                          <p className="!text-[0.9rem] text-[#333]">
                            {t('account_page.pick_up_at', {
                              location: booking.pickUpLocation,
                            })}
                          </p>
                        </div>
                      )}

                      <div className="flex items-center gap-[0.625rem]">
                        <CalendarDays size={16} className="shrink-0 text-[#6B6B6B]" />
                        <p className="!text-[0.9rem] text-[#333]">
                          {t('account_page.date_at_time', {
                            date: formatDate(booking.pickUpDate),
                            time: booking.pickUpTime.slice(0, 5),
                          })}
                        </p>
                      </div>

                      <div className="mt-[0.625rem] flex flex-wrap gap-[0.625rem]">
                        {booking.checkInStatus !== "approved" && (
                          <Link href={`/booking/online-check-in/${booking.id}`}>
                            <Button variant="primary" type="button">
                              {t('account_page.check_in')}
                            </Button>
                          </Link>
                        )}

                        <Link href={`/account/booking/${booking.id}`}>
                          <Button variant="secondary" type="button">
                            {t('account_page.manage_booking')}
                          </Button>
                        </Link>
                      </div>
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
            </section>
          )}

          {/* Past bookings */}
          <section className="rounded-[0.625rem] border border-[#D9D9D9] p-[1.5625rem]">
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
            ) : pastBookings.length === 0 ? (
              <p className="mt-[2.5rem] text-[#6B6B6B]">
                {t('account_page.past_bookings.empty')}
              </p>
            ) : (
              <div className="flex flex-col">
                {pastBookings.map((booking) => (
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

                      <Link
                        href={`/account/booking/${booking.id}`}
                        className="mt-[0.625rem] w-fit"
                      >
                        <Button variant="secondary" type="button">
                          {t('account_page.manage_booking')}
                        </Button>
                      </Link>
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
    </div>
  );
}

'use client';

import { useTranslations } from "next-intl";
import { useState, useEffect } from "react";
import type { Profile } from '@/components/sections/Account/types';
import type { ApiBookingResponse } from "./types";
import LoadingOverlay from '@/components/common/LoadingOverlay';
import WelcomeCard from "../WelcomeCard";
import ProfileNavCard from "../ProfileNavCard";
import SecurityNavCard from "../SecurityNavCard";
import { CarFront, CalendarDays, MapPin, Shield, Globe, Gift, BadgeDollarSign } from 'lucide-react';


interface BookingClientViewProps {
    bookingId: string;
}

export function formatDate(date: string | null | undefined): string {
    if (!date) return '';
    const [year, month, day] = date.slice(0, 10).split('-').map(Number);
    if (!year || !month || !day) return date;
    return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric', // '2-digit' would give "23 Oct 26"
    });
  }

// "60.0000000" -> "60.00". Returns '' when the value is missing/unparseable.
export function formatAmount(value: string | null | undefined): string {
    const n = Number(value);
    if (!Number.isFinite(n)) return value ?? '';
    return n.toFixed(2);
  }


// "18.0000000" -> "18%" (trailing zeros dropped, unknown values pass through)
export function formatPercent(value: string | null | undefined): string {
    const n = Number(value);
    if (!Number.isFinite(n)) return value ?? '';
    return `${n}%`; // 18 -> "18%", 18.5 -> "18.5%"
}

export default function InduvidualBooking({ bookingId }: BookingClientViewProps) {

    const t = useTranslations('')

    const [profile, setProfile] = useState<Profile | null>(null);
    const [userEmail, setUserEmail] = useState('');
    const [error, setError] = useState(false);

    const [isLoading, setIsLoading] = useState(true);

    const [bookingData, setBookingData] = useState<ApiBookingResponse | null>(null);

    const RENTAL_PACKAGE_CATEGORY_ID = 5;


    useEffect(() => {
        let cancelled = false;

        async function load() {
            try {
                const [bookingResponse, profileResponse] = await Promise.all([
                    fetch(`/api/bookings/${bookingId}`),
                    fetch('/api/auth/me'),
                ]);

                const dataBooking = await bookingResponse.json();
                const meData = await profileResponse.json();

                if (cancelled) return;

                if (!bookingResponse.ok || !profileResponse.ok) {
                    setError(true);
                    return;
                }

                setProfile(meData.profile ?? null);
                setUserEmail(meData.user?.email ?? '');
                setBookingData(dataBooking.booking ?? null);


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

    const allCharges = bookingData?.additionalCharges ?? [];

    const taxes = bookingData?.applicableTaxes ?? [];

    const rentalPackage = allCharges.find(
        (charge) => charge.categoryId === RENTAL_PACKAGE_CATEGORY_ID,
      );
      
      // Everything the guest added on top — unknown set, possibly empty
      const selectedExtras = allCharges.filter(
        (charge) =>
          charge.categoryId !== RENTAL_PACKAGE_CATEGORY_ID,
      );

// Outstanding is a *string* ("770.99" / "0.00"), so compare as a number.
// Also false while bookingData is still null (loading) — the section auto-hides.
    const hasOutstanding =
        bookingData?.outstandingBalance != null &&
        Number(bookingData.outstandingBalance.amount) !== 0;

    return (
        <div className="section relative">
            <LoadingOverlay show={isLoading}/>
            <div className="content-wrapper relative z-10 flex flex-row gap-[1.5625rem] py-[3.125rem]">
                <aside className="flex w-full shrink-0 flex-col gap-[1.5625rem] lg:w-[18.75rem]">
                    <WelcomeCard profile={profile} userEmail={userEmail}/>
                    <ProfileNavCard/>
                    <SecurityNavCard/>
                </aside>

                <div className="flex flex-col p-[1.5625rem] border border-[#D9D9D9] rounded-[0.625rem] w-full">
                    <div className="flex flex-col gap-[1.5625rem] w-full">
                        <img
                            src={bookingData?.vehicleImage}
                            alt={bookingData?.vehicleName ?? ''}
                            className="hidden w-full h-[16rem] shrink-0 object-contain sm:block"
                        />
                        <div className="w-full flex flex-row justify-between items-center">
                            <div className="flex flex-col gap-[0.625rem]">
                                <h4>{t('booking_status_page.booking_confirmed.booking_details')}</h4>
                                <p>{bookingData?.bookingNumber}</p>
                            </div>
                            <div className="flex flex-col gap-[0.625rem]">
                                {bookingData?.status == "open" && (
                                    <p>{t('account_page.upcoming')}</p>
                                )}

                                {bookingData?.status == "rental" && (
                                    <p>{t('account_page.on_the_road.title')}</p>
                                )}
                                    
                            </div>
                        </div>
                        
                        <div className="w-full flex flex-col gap-[1.5652rem] p-[1.5652rem] border border-[#D9D9D9] rounded-[0.625rem]">
                            <h5>{t('induvidual_booking_page.your_trip')}</h5>
                            <div className="grid grid-cols-2 grid-rows-2 min-h-[100px]">


                                <div className="col-span-1 flex flex-row gap-[1.5652rem] items-center p-[0.625rem]">
                                    <CarFront strokeWidth={1.5} width={60} height={35} className="object-contain"/>
                                    <p className="!font-medium">{bookingData?.vehicleName}</p>
                                </div>

                                <div className="col-span-1 flex flex-row gap-[1.5652rem] items-center p-[0.625rem]">
                                    <MapPin strokeWidth={1.5} width={60} height={35} className="object-contain"/>
                                    <div>
                                        <p className="!text-[0.8125rem]">{t('induvidual_booking_page.pick_up')}</p>
                                        <p className="!font-medium">{bookingData?.pickUpLocation}</p>
                                        <p className="!text-[0.8125rem]"> {formatDate(bookingData?.pickUpDate)} {bookingData?.pickUpTime} </p>
                                    </div>
                                    
                                </div>


                                <div className="col-span-1 flex flex-row gap-[1.5652rem] items-center p-[0.625rem]">
                                    <CalendarDays strokeWidth={1.5} width={60} height={35} className="object-contain"/>
                                    <div>
                                        <p className="!text-[0.8125rem]">{t('induvidual_booking_page.rental_duration.title')}</p>
                                        <p className="!font-medium"> {t('induvidual_booking_page.rental_duration.days', {days: bookingData?.totalDays ?? 0})}</p>
                                    </div>
                                    
                                </div>

                                <div className="col-span-1 flex flex-row gap-[1.5652rem] items-center p-[0.625rem]">
                                    <MapPin strokeWidth={1.5} width={60} height={35} className="object-contain"/>
                                    <div>
                                        <p className="!text-[0.8125rem]">{t('induvidual_booking_page.return')}</p>
                                        <p className="!font-medium">{bookingData?.returnLocation}</p>
                                        <p className="!text-[0.8125rem]"> {formatDate(bookingData?.returnDate)} {bookingData?.returnTime} </p>
                                    </div>
                                    
                                </div>



                            </div>

                        </div>
                        
                        <div className="w-full flex flex-col gap-[1.5652rem] p-[1.5652rem] border border-[#D9D9D9] rounded-[0.625rem]">
                            <div className="flex flex-row">
                                {rentalPackage && (
                                        <div className="flex flex-row gap-[0.625rem] min-h-[4.6875rem] p-[0.625rem] w-full items-center">
                                            <Shield strokeWidth={1} width={60} height={35}/>
                                            <div>
                                                <p className="!text-[0.8125rem]"> {t('induvidual_booking_page.plan')} </p>
                                                <p className="!font-medium"> {rentalPackage.name} </p>
                                            </div>
                                        </div>
                                )}
                                        <div className="flex flex-row gap-[0.625rem] min-h-[4.6875rem] p-[0.625rem] w-full items-center">
                                            <Globe strokeWidth={1} width={60} height={35}/>
                                            <div>
                                                <p className="!text-[0.8125rem]"> {t('induvidual_booking_page.Booked_Through')} </p>
                                                {bookingData?.platform == "rcsl_web" ? (
                                                    <p className="!font-medium">Website</p>
                                                ) : (
                                                    <p className="!font-medium">{bookingData?.platform}</p>
                                                )}
                                                <p className="!font-medium">  </p>
                                            </div>
                                        </div>

                            </div>
                            
                        </div>

                        <div className="w-full flex flex-col gap-[1.5652rem] p-[1.5652rem] border border-[#D9D9D9] rounded-[0.625rem]">
                                <h5>{t('induvidual_booking_page.summary')}</h5>

                                <div className="w-full flex flex-row justify-between items-center">
                                    <div className="flex flex-row gap-[0.9375rem] items-center">
                                        <CarFront strokeWidth={1} width={30} height={30}/>

                                        <div className="flex flex-col justify-right">

                                            <p>{bookingData?.vehicleName}</p>
                                            <div className="flex flex-row gap-[0.3125rem]">
                                                <p className="!text-[0.75rem]">USD {bookingData?.vehicleDailyPrice?.amount} / {t('reservation_page.day')}</p>
                                                <p className="!text-[0.75rem]">x</p>
                                                <p className="!text-[0.75rem]">{t('induvidual_booking_page.rental_duration.days', {days: bookingData?.totalDays ?? 0})}</p>
                                            </div>

                                        </div>
                                    </div>
                                    <div className="flex flex-col justify-right">
                                        <p className="!font-medium !text-right">USD {bookingData?.vehiclePrice?.amount}</p>
                                    </div>
                                </div>


                                {rentalPackage && (   
                                <div className="w-full flex flex-row justify-between items-center">
                                    <div className="flex flex-row gap-[0.9375rem] items-center">
                                        <Shield strokeWidth={1} width={30} height={30}/>


                                        <div className="flex flex-col justify-right">
                                            <p>{rentalPackage.name} {t('induvidual_booking_page.plan')}</p>
                                                {rentalPackage.chargeType === "daily" ? (
                                                    <div className="flex flex-row gap-[0.3125rem]">
                                                    <p className="!text-[0.75rem]">USD {formatAmount(rentalPackage.unitPrice)}</p>
            
                                                    <p className="!text-[0.75rem]">/ {t('reservation_page.day')}</p>
                                                    <p className="!text-[0.75rem]">x</p>
                                                    <p className="!text-[0.75rem]">{t('induvidual_booking_page.rental_duration.days', {days: bookingData?.totalDays ?? 0})}</p>
                                                    </div>
                                                ) :  rentalPackage.chargeType === "percent" ? (
                                                    <div className="flex flex-row gap-[0.3125rem]">
                                                        <p className="!text-[0.75rem]">{formatPercent(rentalPackage.unitPrice)}</p>
                                                    </div>                                             
                                                ) : (
                                                    <div className="flex flex-row gap-[0.3125rem]">
                                                        <p className="!text-[0.75rem]">USD {formatAmount(rentalPackage.unitPrice)}</p>
                                                    </div>   
                                                )}
                                        </div>
                                    </div>
                                    <p className="!font-medium">USD {rentalPackage.totalPrice?.amount}</p>
                                </div>
                                )}


                                {selectedExtras.length > 0 && (
                                    <div className="flex flex-col gap-[0.625rem]">
                                        
                                        <div className="flex flex-row gap-[0.9375rem] items-center">
                                                <Gift strokeWidth={1} width={30} height={30}/>
                                                <p className="!font-medium">{t('reservation_page.plans_and_extras.extras')}</p>
                                        </div>

                                    {selectedExtras.map((charge) => (
                                        <div key={charge.id} className="w-full flex flex-row justify-between items-center mb-[0.3125rem]">
                                            <div className="flex flex-row gap-[0.9375rem]">
                                                <div className="w-[30px]"></div>


                                                <div className="flex flex-col justify-right">
                                                    <p className="">{charge.quantity} x {charge.name}</p>
                                                    {charge.chargeType === "daily" ? (
                                                        <div className="flex flex-row gap-[0.3125rem]">
                                                            <p className="!text-[0.75rem]">USD {formatAmount(charge.unitPrice)}</p>
                                                            <p className="!text-[0.75rem]">/ {t('reservation_page.day')}</p>
                                                            <p className="!text-[0.75rem]">x</p>
                                                            <p className="!text-[0.75rem]">{t('induvidual_booking_page.rental_duration.days', {days: bookingData?.totalDays ?? 0})}</p>
                                                        </div>
                                                    ) : charge.chargeType === "percent" ? (
                                                        <div className="flex flex-row gap-[0.3125rem]">
                                                            <p className="!text-[0.75rem]">{formatPercent(charge.unitPrice)}</p>
                                                        </div>                                                       
                                                    ) : (
                                                        <div className="flex flex-row gap-[0.3125rem]">
                                                            <p className="!text-[0.75rem]">USD {formatAmount(charge.unitPrice)}</p>
                                                        </div>
                                                    )}
                                                </div>


                                            </div>
                                            <p className="!font-medium">USD {charge.totalPrice?.amount}</p>
                                        </div>

                                    ))}


                                    </div>
                                )}

                                {taxes.length > 0 && (
                                    <div className="flex flex-col gap-[0.625rem]">
                                            
                                        <div className="flex flex-row gap-[0.9375rem] items-center">
                                                <BadgeDollarSign strokeWidth={1} width={30} height={30}/>
                                                <p className="!font-medium">{t('reservation_page.applicable_taxes')}</p>
                                        </div>

                                    {taxes.map((tax, index) => (
                                        <div key={index} className="w-full flex flex-row justify-between items-center">
                                            <div className="flex flex-row gap-[0.9375rem]">
                                                <div className="w-[30px]"></div>
                                                <p className="!text-[0.875rem]">{tax.name}</p>
                                            </div>
                                            <p className="!font-medium">USD {tax.totalAmount?.amount}</p>
                                        </div>

                                    ))}


                                    </div>                                    
                                )}

                                <div className="h-[1px] w-full bg-[#D9D9D9]"></div>

                                <div className="w-full flex flex-row justify-between items-center">
                                    <p className="!text-[1.125rem] !font-medium">{t('reservation_page.total')}</p>
                                    <p className="!text-[1.125rem] !font-medium">USD {bookingData?.totalAmount?.amount}</p>
                                </div>

                        </div>

                        
                        {hasOutstanding && (
                            <div className="w-full flex flex-col gap-[1.5652rem] p-[1.5652rem] border border-[#D9D9D9] rounded-[0.625rem]">
                                <div className="w-full flex flex-row items-center justify-between">
                                    {/* Total Amount */}
                                    <div className="flex flex-1 flex-col items-center gap-[0.625rem]">
                                        <p className="!text-[0.8125rem]">{t('induvidual_booking_page.total_amount')}</p>
                                        <p className="!font-medium">USD {bookingData?.totalAmount?.amount}</p>
                                    </div>

                                    <p className="!font-medium">-</p>

                                    {/* Paid */}
                                    <div className="flex flex-1 flex-col items-center gap-[0.625rem]">
                                        <p className="!text-[0.8125rem]">{t('induvidual_booking_page.paid')}</p>
                                        <p className="!font-medium">USD {bookingData?.totalPaid?.amount}</p>
                                    </div>

                                    <p className="!font-medium">=</p>

                                    {/* Outstanding */}
                                    <div className="flex flex-1 flex-col items-center gap-[0.625rem]">
                                        <p className="!text-[0.8125rem]">{t('induvidual_booking_page.outstanding_balance')}</p>
                                        <p className="!font-medium">USD {bookingData?.outstandingBalance?.amount}</p>
                                    </div>
                                </div>
                            </div>
                        )}







                    </div>
                </div>
            </div>

        </div>
    )

}
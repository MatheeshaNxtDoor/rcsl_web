'use client';

import { sendGAEvent } from '@next/third-parties/google';

declare global {
  interface Window {
    dataLayer?: Object[];
    gtag?: (...args: any[]) => void;
  }
}

/**
 * Universal analytics tracker supporting both Google Tag Manager (dataLayer)
 * and Google Analytics 4 (gtag / sendGAEvent).
 */
export function trackEvent(eventName: string, params: Record<string, any> = {}) {
  if (typeof window === 'undefined') return;

  // 1. Push to GTM dataLayer
  try {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({
      event: eventName,
      ...params,
    });
  } catch (err) {
    console.warn('[Analytics] GTM event failed:', err);
  }

  // 2. Dispatch to GA4 via gtag / sendGAEvent
  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, params);
    } else {
      sendGAEvent('event', eventName, params);
    }
  } catch (err) {
    // If GA is not initialized, ignore gracefully
  }
}

/**
 * 1. Search Vehicles Event
 */
export function trackSearchVehicles(data: {
  pickupLocation?: string | number;
  dropoffLocation?: string | number;
  pickupDate?: string;
  dropoffDate?: string;
  pickupTime?: string;
  dropoffTime?: string;
  driverAge?: string | number;
}) {
  trackEvent('search_vehicles', {
    event_category: 'reservation',
    pickup_location: data.pickupLocation,
    dropoff_location: data.dropoffLocation,
    pickup_date: data.pickupDate,
    dropoff_date: data.dropoffDate,
    pickup_time: data.pickupTime,
    dropoff_time: data.dropoffTime,
    driver_age: data.driverAge,
  });
}

/**
 * 2. Select a Vehicle Event
 */
export function trackSelectVehicle(vehicle: {
  id: string | number;
  name: string;
  category?: string | null;
  transmission?: string;
  dailyRate?: number;
  totalPrice?: number;
  currency?: string;
}) {
  trackEvent('select_vehicle', {
    event_category: 'reservation',
    item_id: vehicle.id,
    item_name: vehicle.name,
    item_category: vehicle.category,
    transmission: vehicle.transmission,
    price: vehicle.dailyRate ?? vehicle.totalPrice,
    value: vehicle.totalPrice,
    currency: vehicle.currency || 'USD',
  });
}

/**
 * 3. Add Extras / Plans Event
 */
export function trackAddExtrasPlans(data: {
  type: 'plan' | 'extra';
  id: string | number;
  name: string;
  price?: number;
  quantity?: number;
  currency?: string;
}) {
  trackEvent('add_extras_plans', {
    event_category: 'reservation',
    item_type: data.type,
    item_id: data.id,
    item_name: data.name,
    price: data.price,
    quantity: data.quantity ?? 1,
    currency: data.currency || 'USD',
  });
}

/**
 * 4. Start Checkout Event
 */
export function trackStartCheckout(data: {
  vehicleId?: string | number;
  vehicleName?: string;
  planName?: string | null;
  extrasCount?: number;
  totalAmount: number;
  currency?: string;
  rentalDays?: number;
}) {
  trackEvent('start_checkout', {
    event_category: 'reservation',
    item_id: data.vehicleId,
    item_name: data.vehicleName,
    selected_plan: data.planName,
    extras_count: data.extrasCount ?? 0,
    value: data.totalAmount,
    currency: data.currency || 'USD',
    rental_days: data.rentalDays,
  });
}

/**
 * 5. Booking Confirmed Event
 */
export function trackBookingConfirmed(data: {
  bookingNumber?: string | null;
  amount: number | string;
  currency?: string;
  vehicleName?: string;
  paymentType?: string;
  status?: string;
}) {
  trackEvent('booking_confirmed', {
    event_category: 'reservation',
    transaction_id: data.bookingNumber || undefined,
    value: typeof data.amount === 'string' ? parseFloat(data.amount) || 0 : data.amount,
    currency: data.currency || 'USD',
    vehicle_name: data.vehicleName,
    payment_type: data.paymentType,
    booking_status: data.status || 'confirmed',
  });
}

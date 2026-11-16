import * as React from "react";
import { after, NextRequest, NextResponse } from "next/server";
import { and, eq, inArray, isNull, ne } from "drizzle-orm";
import { Resend } from "resend";

import OnlineCheckin, {
  getOnlineCheckinTranslations,
} from "@/components/email-templates/OnlineCheckin";

import { db } from "@/db/index";
import {
  billingAddresses,
  bookings,
  cartAdditionalCharges,
  cnacellationPolicies,
  customerProfiles,
  neonAuthUsers,
  onlineCheckInDocuments,
  onlineCheckIns,
  reservationAdditionalCharges,
  reservationModifications,
  reservatonsCancellations,
  savedCarts,
  transactions,
  whitelistPackageCategories,
} from "@/db/schema";
import { getPurchaseOrder } from "@/lib/hq-api/get-purchase-order";

type ChargeInput = {
  id: number;
  selected?: boolean;
  selected_quantity: number;
  additional_charge_category?: {
    id?: number;
  };
};

// HQ additional-charge category for rental plans (Standard / Plus /
// Premium).
const RENTAL_PACKAGE_CATEGORY_ID = 5;

function splitDateTime(value: unknown, fieldName: string) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`Missing or invalid ${fieldName}`);
  }

  const [date, time] = value.trim().split(/\s+/, 2);

  if (!date || !time) {
    throw new Error(`Invalid ${fieldName} format: ${value}`);
  }

  return { date, time };
}

async function getWhitelistedCategoryIds(): Promise<Set<number>> {
  const whitelistedRows = await db
    .select({
      categoryId: whitelistPackageCategories.categoryId,
    })
    .from(whitelistPackageCategories)
    .where(ne(whitelistPackageCategories.whitelistInactive, true));

  return new Set(
    whitelistedRows.map((entry) => Number(entry.categoryId)),
  );
}

export async function POST(request: NextRequest) {
  let body: unknown;

  try {
    body = await request.json();
  } catch (error) {
    console.error("Webhook parsing error:", error);

    return NextResponse.json(
      { error: "Invalid webhook payload" },
      { status: 400 },
    );
  }

  // Captured before the response returns: processReservation runs inside
  // after() and needs an absolute origin for the internal auth call.
  const origin = request.nextUrl.origin;

  after(async () => {
    try {
      await processReservation(body, origin);
    } catch (error) {
      console.error("Background reservation processing failed:", error);
    }
  });

  return NextResponse.json(
    {
      received: true,
      message: "Reservation webhook accepted",
    },
    { status: 201 },
  );
}

async function deleteReservation(id: number) {
  const reservationBookings = await db
    .select({
      bookingId: bookings.id,
      cartId: bookings.cartId,
    })
    .from(bookings)
    .where(eq(bookings.hq_id, String(id)));

  if (reservationBookings.length === 0) {
    console.log("No local booking found for deleted reservation", {
      reservationId: id,
    });
    return;
  }

  // Delete cancellations first

  const cartIds = [
    ...new Set(
      reservationBookings
        .map(({ cartId }) => cartId)
        .filter((cartId): cartId is string => Boolean(cartId)),
    ),
  ];

  const cartRows = cartIds.length
    ? await db
      .select({
        id: savedCarts.id,
        transactionId: savedCarts.transactionId,
      })
      .from(savedCarts)
      .where(inArray(savedCarts.id, cartIds))
    : [];

  const transactionIds = [
    ...new Set(
      cartRows
        .map(({ transactionId }) => transactionId)
        .filter((transactionId): transactionId is string =>
          Boolean(transactionId),
        ),
    ),
  ];

  // Neon HTTP does not support interactive transactions. Keep these operations
  // explicitly ordered. Since saved_carts.transaction_id references
  // transactions.id, clear the references before deleting the transactions.
  if (transactionIds.length > 0) {
    if (cartIds.length > 0) {
      await db
        .update(savedCarts)
        .set({ transactionId: null })
        .where(inArray(savedCarts.id, cartIds));
    }

    await db
      .delete(transactions)
      .where(inArray(transactions.id, transactionIds));
  }

  if (cartIds.length > 0) {
    await db
      .delete(cartAdditionalCharges)
      .where(inArray(cartAdditionalCharges.cartId, cartIds));
  }

  const bookingIds = reservationBookings.map(({ bookingId }) => bookingId);

  // Delete the records that reference the bookings before the bookings
  // themselves — their foreign keys would otherwise block the delete.
  const checkIns = await db
    .select({ id: onlineCheckIns.id })
    .from(onlineCheckIns)
    .where(inArray(onlineCheckIns.bookingId, bookingIds));

  const checkInIds = checkIns.map(({ id }) => id);

  if (checkInIds.length > 0) {
    await db
      .delete(onlineCheckInDocuments)
      .where(inArray(onlineCheckInDocuments.onlineCheckInId, checkInIds));
  }

  await db
    .delete(onlineCheckIns)
    .where(inArray(onlineCheckIns.bookingId, bookingIds));

  await db
    .delete(reservatonsCancellations)
    .where(inArray(reservatonsCancellations.bookingId, bookingIds));

  // Modification charges reference the modification records — drop
  // them before the modifications themselves.
  const modificationRows = await db
    .select({ id: reservationModifications.id })
    .from(reservationModifications)
    .where(inArray(reservationModifications.bookingId, bookingIds));

  const modificationIds = modificationRows.map(({ id }) => id);

  if (modificationIds.length > 0) {
    await db
      .delete(reservationAdditionalCharges)
      .where(
        inArray(
          reservationAdditionalCharges.reservationModificationId,
          modificationIds
        )
      );
  }

  await db
    .delete(reservationModifications)
    .where(inArray(reservationModifications.bookingId, bookingIds));

  await db.delete(bookings).where(eq(bookings.hq_id, String(id)));

  if (cartIds.length > 0) {
    await db.delete(savedCarts).where(inArray(savedCarts.id, cartIds));
  }

  console.log("Deleted reservation", {
    reservationId: id,
    bookingCount: reservationBookings.length,
    cartCount: cartIds.length,
    transactionCount: transactionIds.length,
  });
}

async function updateReservation(id: number) {
  // Find the local booking + cart for this HQ reservation.
  const [row] = await db
    .select({ bookingId: bookings.id, cart: savedCarts })
    .from(bookings)
    .innerJoin(savedCarts, eq(bookings.cartId, savedCarts.id))
    .where(eq(bookings.hq_id, String(id)))
    .limit(1);

  if (!row) {
    console.log("No local booking found for updated reservation", {
      reservationId: id,
    });
    return;
  }

  const { cart } = row;

  const reservationApiUrl = process.env.RESERVATION_API_URL;
  const reservationApiKey = process.env.RESERVATION_API_KEY;

  if (!reservationApiUrl || !reservationApiKey) {
    throw new Error("Missing reservation API configuration");
  }

  // Fetch the reservation from HQ.
  const bookingResponse = await fetch(
    `${reservationApiUrl}/car-rental/reservations/${encodeURIComponent(id)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Basic ${reservationApiKey}`,
        Accept: "application/json",
      },
      cache: "no-store",
    },
  );

  const bookingData = await bookingResponse.json();

  if (!bookingResponse.ok || bookingData?.success === false) {
    throw new Error(`Unable to fetch reservation ${id} from HQ`);
  }

  const data = bookingData?.data;
  const reservation = data?.reservation;

  if (!reservation) {
    throw new Error(
      `HQ response for reservation ${id} is missing reservation data`,
    );
  }

  // ---- HQ-side cancellation -------------------------------------------
  // HQ reports cancellations through the updated action via
  // cancellation_date. Log it locally and stop — nothing else on a
  // cancelled reservation is worth syncing.
  if (reservation.cancellation_date) {
    const [existingCancellation] = await db
      .select({ id: reservatonsCancellations.id })
      .from(reservatonsCancellations)
      .where(eq(reservatonsCancellations.bookingId, row.bookingId))
      .limit(1);

    if (existingCancellation) {
      console.log("Cancellation already logged for updated reservation", {
        reservationId: id,
      });
      return;
    }

    // Resolve the plan's cancellation policy where possible so the
    // record matches the self-service flow.
    const charges = Array.isArray(data?.selected_additional_charges)
      ? data.selected_additional_charges
      : [];

    const packageCharges = charges.filter(
      (charge: ChargeInput) =>
        charge.additional_charge_category?.id ===
        RENTAL_PACKAGE_CATEGORY_ID,
    );

    const planCharge =
      packageCharges.find((charge: ChargeInput) => charge.selected === true) ??
      packageCharges[0];

    let policyId: string | null = null;

    if (planCharge?.label) {
      const [policy] = await db
        .select({ id: cnacellationPolicies.id })
        .from(cnacellationPolicies)
        .where(eq(cnacellationPolicies.planKey, planCharge.label))
        .limit(1);

      policyId = policy?.id ?? null;
    }

    const reason =
      typeof reservation.cancellation_comments === "string" &&
        reservation.cancellation_comments.trim()
        ? reservation.cancellation_comments.trim()
        : "Cancelled on HQ";

    await db.insert(reservatonsCancellations).values({
      bookingId: row.bookingId,
      policyId,
      cancellationReason: reason,
    });

    // Keep the local booking consistent with the self-service flow.
    await db
      .update(bookings)
      .set({ status: "cancelled" })
      .where(eq(bookings.id, row.bookingId));

    console.log("Logged HQ-side cancellation for reservation", {
      reservationId: id,
      bookingId: row.bookingId,
    });

    return;
  }

  const { date: pickUpDate, time: pickUpTime } = splitDateTime(
    reservation.pick_up_date,
    "pick_up_date",
  );
  const { date: returnDate, time: returnTime } = splitDateTime(
    reservation.return_date,
    "return_date",
  );

  // ---- Compare with the local cart and collect what changed ---------
  const cartChanges: Partial<typeof savedCarts.$inferInsert> = {};
  const changedFields: string[] = [];

  if (cart.pickUpDate !== pickUpDate) {
    cartChanges.pickUpDate = pickUpDate;
    changedFields.push("pickUpDate");
  }

  if (cart.pickUpTime !== pickUpTime) {
    cartChanges.pickUpTime = pickUpTime;
    changedFields.push("pickUpTime");
  }

  if (cart.returnDate !== returnDate) {
    cartChanges.returnDate = returnDate;
    changedFields.push("returnDate");
  }

  if (cart.returnTime !== returnTime) {
    cartChanges.returnTime = returnTime;
    changedFields.push("returnTime");
  }

  if (cart.pickUpLocation !== reservation.pick_up_location_id) {
    cartChanges.pickUpLocation = reservation.pick_up_location_id;
    changedFields.push("pickUpLocation");
  }

  if (cart.returnLocation !== reservation.return_location_id) {
    cartChanges.returnLocation = reservation.return_location_id;
    changedFields.push("returnLocation");
  }

  if (cart.vehicleClassId !== reservation.vehicle_class_id) {
    cartChanges.vehicleClassId = reservation.vehicle_class_id;
    changedFields.push("vehicleClassId");
  }

  if (Object.keys(cartChanges).length > 0) {
    await db
      .update(savedCarts)
      .set(cartChanges)
      .where(eq(savedCarts.id, cart.id));
  }

  // ---- Additional charges: replace with HQ's current selection ------
  // Wiping and re-adding is simpler than diffing. Only charges whose
  // category is whitelisted are stored.
  const whitelistedCategoryIds = await getWhitelistedCategoryIds();

  const charges = Array.isArray(data?.selected_additional_charges)
    ? data.selected_additional_charges
    : [];

  await db
    .delete(cartAdditionalCharges)
    .where(eq(cartAdditionalCharges.cartId, cart.id));

  const allowedCharges = charges.filter(
    (charge: ChargeInput) =>
      whitelistedCategoryIds.has(
        Number(charge.additional_charge_category?.id),
      ),
  );

  if (allowedCharges.length > 0) {
    await db.insert(cartAdditionalCharges).values(
      allowedCharges.map((charge: ChargeInput) => ({
        cartId: cart.id,
        additionalChargeId: charge.id,
        quantity: charge.selected_quantity,
      })),
    );
  }

  console.log("Synced updated reservation", {
    reservationId: id,
    cartId: cart.id,
    changedFields,
    additionalCharges: allowedCharges.length,
  });
}

async function processReservation(body: any, origin: string) {
  try {
    const action = body?.action;
    const id = Number(body?.data?.id);

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { error: "Missing or invalid Reservation ID" },
        { status: 400 },
      );
    }

    if (action === "deleted") {
      await deleteReservation(id);

      return NextResponse.json(
        { message: "Booking deleted", reservationId: id },
        { status: 200 },
      );
    }

    if (action === "updated") {
      await updateReservation(id);

      return NextResponse.json(
        { message: "Reservation updated", reservationId: id },
        { status: 200 },
      );
    }

    // Ignore webhook actions that this route does not handle.
    if (action !== "created") {
      return NextResponse.json({ message: "Action ignored" }, { status: 200 });
    }

    // Check whether this HQ reservation was already imported.
    const existingBooking = await db
      .select({ id: bookings.id })
      .from(bookings)
      .where(eq(bookings.hq_id, String(id)))
      .limit(1);

    if (existingBooking.length > 0) {
      return NextResponse.json(
        { message: "Booking already exists" },
        { status: 200 },
      );
    }

    const reservationApiUrl = process.env.RESERVATION_API_URL;
    const reservationApiKey = process.env.RESERVATION_API_KEY;

    if (!reservationApiUrl || !reservationApiKey) {
      throw new Error("Missing reservation API configuration");
    }

    // Fetch the reservation from HQ.
    const bookingResponse = await fetch(
      `${reservationApiUrl}/car-rental/reservations/${encodeURIComponent(id)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Basic ${reservationApiKey}`,
          Accept: "application/json",
        },
        cache: "no-store",
      },
    );

    const bookingData = await bookingResponse.json();

    if (!bookingResponse.ok || bookingData?.success === false) {
      return NextResponse.json(
        { error: "Unable to fetch reservation from HQ" },
        { status: 502 },
      );
    }

    const data = bookingData?.data;
    const reservation = data?.reservation;
    const customer = data?.customer;

    if (!reservation || !customer?.id) {
      return NextResponse.json(
        { error: "HQ response is missing reservation or customer data" },
        { status: 422 },
      );
    }

    const tourOperator = data?.tour_operator;
    const hasTourOperator =
      tourOperator !== null &&
      typeof tourOperator === "object" &&
      Object.keys(tourOperator).length > 0;

    const limitedMileage = reservation?.rate_type_id;
    const isLimitedMileage =
      limitedMileage !== null
      && limitedMileage === 1;

    const { date: pickUpDate, time: pickUpTime } = splitDateTime(
      reservation.pick_up_date,
      "pick_up_date",
    );
    const { date: returnDate, time: returnTime } = splitDateTime(
      reservation.return_date,
      "return_date",
    );

    // Find the customer by the HQ customer ID.
    const existingCustomer = await db
      .select()
      .from(customerProfiles)
      .where(eq(customerProfiles.hq_id, String(customer.id)))
      .limit(1);

    // This must be === 0, not < 0. Array.length can never be negative.
    let customerProfile = existingCustomer[0];
    let billingAddressId: string | null = null;
    let authUserId: string | null = null;

    if (!customerProfile) {
      // Key the profile by a real Neon auth user id (never the email)
      // so this HQ customer can sign in with the website later. HQ
      // customers without an email keep the Unlinked- placeholder.
      const email = String(customer.email ?? "")
        .trim()
        .toLowerCase();

      if (email) {
        // Registered or force-created earlier? Reuse that user.
        const [existingNeonUser] = await db
          .select({ id: neonAuthUsers.id })
          .from(neonAuthUsers)
          .where(eq(neonAuthUsers.email, email))
          .limit(1);

        if (existingNeonUser) {
          authUserId = existingNeonUser.id;
        } else {
          // Force-create the auth user. Never fail the reservation
          // import over the auth service: on failure just fall back.
          let createOk = false;
          let createData: any = null;

          try {
            const createRes = await fetch(
              `${origin}/api/auth/admin-create-user`,
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  email,
                  firstName: customer.first_name ?? "",
                  lastName: customer.last_name ?? "",
                }),
              },
            );

            createData = await createRes.json().catch(() => null);
            createOk = createRes.ok;
          } catch {
            createOk = false;
          }

          if (createOk && createData?.user?.id) {
            authUserId = String(createData.user.id);
          } else {
            // Lost a race (created moments ago)? Re-check before
            // falling back.
            const [racedUser] = await db
              .select({ id: neonAuthUsers.id })
              .from(neonAuthUsers)
              .where(eq(neonAuthUsers.email, email))
              .limit(1);

            authUserId = racedUser?.id ?? null;
          }
        }

        // The person may already have a website profile (e.g. signed
        // up but never booked). Link it to this HQ customer instead of
        // violating the auth_user_id unique constraint — but only if
        // it is not already bound to a different HQ customer.
        if (authUserId) {
          const [linkedProfile] = await db
            .update(customerProfiles)
            .set({ hq_id: String(customer.id) })
            .where(
              and(
                eq(customerProfiles.authUserId, authUserId),
                isNull(customerProfiles.hq_id),
              ),
            )
            .returning();

          if (linkedProfile) {
            customerProfile = linkedProfile;
          }
        }
      }
    }

    if (!customerProfile) {
      const insertedCustomer = await db
        .insert(customerProfiles)
        .values({
          hq_id: String(customer.id),
          authUserId: authUserId ?? `Unlinked-${customer.id}`,
          firstName: customer.first_name ?? "",
          lastName: customer.last_name ?? "",
          dateOfBirth: customer.birthdate ?? null,
          phone: customer.phone || "+1234567890",
        })
        .returning();

      customerProfile = insertedCustomer[0];

      if (!customerProfile) {
        throw new Error("Customer profile could not be created");
      }

      const insertedBillingAddress = await db
        .insert(billingAddresses)
        .values({
          customerId: customerProfile.id,
          country: customer.country || "USA",
          address: customer.address || "123 Main St",
          addressSecondary: customer.address_secondary || "Apt 1",
          city: customer.city || "New York",
          state: customer.state || "NY",
          zip: customer.zip || "10001",
        })
        .returning({ id: billingAddresses.id });

      billingAddressId = insertedBillingAddress[0]?.id ?? null;
    } else {
      const existingBillingAddress = await db
        .select({ id: billingAddresses.id })
        .from(billingAddresses)
        .where(eq(billingAddresses.customerId, customerProfile.id))
        .limit(1);

      billingAddressId = existingBillingAddress[0]?.id ?? null;
    }


    const newCart = await db
      .insert(savedCarts)
      .values({
        customerId: customerProfile.id,
        pickUpDate,
        pickUpTime,
        returnDate,
        returnTime,
        pickUpLocation: reservation.pick_up_location_id,
        returnLocation: reservation.return_location_id,
        brandId: reservation.brand_id,
        vehicleClassId: reservation.vehicle_class_id,
        limitedMileage: isLimitedMileage,
      })
      .returning({ id: savedCarts.id });

    const cart = newCart[0];

    if (!cart) {
      throw new Error("Saved cart could not be created");
    }

    // Only store charges whose category is whitelisted.
    const whitelistedCategoryIds = await getWhitelistedCategoryIds();

    const additionalCharges = (
      Array.isArray(data?.selected_additional_charges)
        ? data.selected_additional_charges
        : []
    ).filter(
      (charge: ChargeInput) =>
        whitelistedCategoryIds.has(
          Number(charge.additional_charge_category?.id),
        ),
    );

    if (additionalCharges.length > 0) {
      await db.insert(cartAdditionalCharges).values(
        additionalCharges.map((charge: ChargeInput) => ({
          cartId: cart.id,
          additionalChargeId: charge.id,
          quantity: charge.selected_quantity,
        })),
      );
    }

    // Use the HQ purchase order when a tour operator exists.
    // Otherwise use the reservation ID as the deterministic fallback.

    // Fallback booking number (prefixed_id, or raw id)
    const fallbackBookingNumber = reservation?.prefixed_id || String(id);
    let purchaseOrderId = fallbackBookingNumber;

    if (hasTourOperator) {
      try {
        const po = (await getPurchaseOrder(id))?.trim();
        if (po && po !== "no-purchase") {
          purchaseOrderId = po;
        }
      } catch (err) {
        console.error(`Failed to scrape purchase order for reservation ${id}:`, err);
        // Fall back gracefully so the booking creation still succeeds
        purchaseOrderId = fallbackBookingNumber;
      }
    }



    const insertedBooking = await db
      .insert(bookings)
      .values({
        cartId: cart.id,
        hq_id: String(id),
        status: "confirmed",
        billingAddress: billingAddressId,
        platform:
          hasTourOperator && tourOperator.name ? tourOperator.name : "rcsl_web",
        bookingNumber: purchaseOrderId,
      })
      .returning({
        id: bookings.id,
        bookingNumber: bookings.bookingNumber,
      });

    const booking = insertedBooking[0];

    if (!booking) {
      throw new Error("Booking could not be created");
    }

    console.log("Imported reservation", {
      reservationId: id,
      cartId: cart.id,
      bookingId: booking.id,
      purchaseOrderId,
    });

    // Send online check-in email to the customer
    const recipientEmail = String(customer.email ?? "").trim().toLowerCase();
    if (recipientEmail && process.env.RESEND_API_KEY) {
      try {
        const resend = new Resend(process.env.RESEND_API_KEY);
        const bookingNumber = booking.bookingNumber || purchaseOrderId || String(id);
        const recipientName = [customer.first_name, customer.last_name]
          .filter(Boolean)
          .join(" ");
        const userLocale =
          typeof customer.language === "string" && customer.language
            ? customer.language.toLowerCase().slice(0, 2)
            : "en";
        const translations = getOnlineCheckinTranslations(userLocale);
        const subject = translations.subject.replace("{booking_number}", bookingNumber);
        const checkinUrl = `${origin}/booking/online-check-in/${booking.id}`;

        const emailResult = await resend.emails.send({
          from:
            `Reservations - Rentalcars Sri Lanka <reservations@${process.env.RESEND_FROM_EMAIL}>`,
          to: recipientEmail,
          subject,
          react: React.createElement(OnlineCheckin, {
            bookingNumber,
            recipientName: recipientName || undefined,
            checkinUrl,
            locale: userLocale,
          }),
        });

        console.log("Sent online check-in email", {
          emailId: emailResult.data?.id,
          recipientEmail,
          bookingNumber,
          error: emailResult.error,
        });
      } catch (emailError) {
        console.error("Failed to send online check-in email:", emailError);
      }
    }

    return NextResponse.json(
      {
        message: "Booking created",
        purchaseOrderId,
        cartId: cart.id,
        bookingId: booking.id,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Reservation webhook error:", error);

    return NextResponse.json(
      { error: "Failed to process reservation" },
      { status: 500 },
    );
  }
}

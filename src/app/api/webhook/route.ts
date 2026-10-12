import { after, NextRequest, NextResponse } from "next/server";
import { eq, inArray } from "drizzle-orm";

import { db } from "@/db/index";
import {
  billingAddresses,
  bookings,
  cartAdditionalCharges,
  customerProfiles,
  savedCarts,
  transactions,
} from "@/db/schema";
import { getPurchaseOrder } from "@/lib/hq-api/get-purchase-order";

type ChargeInput = {
  id: number;
  selected_quantity: number;
};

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

  after(async () => {
    try {
      await processReservation(body);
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

async function processReservation(body: any) {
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

    if (!customerProfile) {
      const insertedCustomer = await db
        .insert(customerProfiles)
        .values({
          hq_id: String(customer.id),
          authUserId: customer.email || `Unlinked-${customer.id}`,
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
      })
      .returning({ id: savedCarts.id });

    const cart = newCart[0];

    if (!cart) {
      throw new Error("Saved cart could not be created");
    }

    const additionalCharges = data?.selected_additional_charges;

    if (Array.isArray(additionalCharges) && additionalCharges.length > 0) {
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
    const purchaseOrderId = hasTourOperator
      ? await getPurchaseOrder(id)
      : `RCSL-${String(id).padStart(5, "0")}`;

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

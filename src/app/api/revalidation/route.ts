import { NextRequest, NextResponse } from "next/server";
import { ne } from "drizzle-orm";
import { db } from "@/db/index";
import { whitelistPackageCategories } from "@/db/schema";

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();

        const {
            pick_up_date,
            drop_off_date,
            pick_up_time,
            drop_off_time,
            pick_up_location,
            drop_off_location,
            vehicle_class_id,
            additional_charges,
            coupon_code,
            limited_mileage,
        } = body;

        // Validate required values
        if (
            !pick_up_date ||
            !drop_off_date ||
            !pick_up_time ||
            !drop_off_time ||
            !pick_up_location ||
            !drop_off_location ||
            !vehicle_class_id
        ) {
            return NextResponse.json(
                {
                    error: "Missing required reservation fields",
                },
                { status: 400 }
            );
        }

        const params = new URLSearchParams({
            pick_up_date: `${pick_up_date}`,
            pick_up_time: `${pick_up_time}`,

            return_date: `${drop_off_date}`,
            return_time: `${drop_off_time}`,

            pick_up_location: `${pick_up_location}`,
            return_location: `${drop_off_location}`,

            vehicle_class_id: `${vehicle_class_id}`,

            brand_id: "1",
        });

        if (limited_mileage === true) {
            params.set("rate_code", String(process.env.LIMITED_MILEAGE_CODE));
        } else {
            params.set("rate_code", String(process.env.UNLIMITED_MILEAGE_CODE))
        }

        // One parameter per selected charge: "16" (plan / qty 1)
        // or "18_2" (id_quantity for qty > 1)
        if (Array.isArray(additional_charges)) {
            for (const charge of additional_charges) {
                params.append("additional_charges[]", `${charge}`);
            }
        }

        // Discount code, when the user applied one
        if (coupon_code) {
            params.set("coupon_code", `${coupon_code}`);
        }

        const revalidationResponse = await fetch(
            `${process.env.RESERVATION_API_URL}/car-rental/reservations/additional-charges?${params.toString()}`,
            {
                method: "GET",
                headers: {
                    Authorization: `Basic ${process.env.RESERVATION_API_KEY}`
                },
            }
        );

        const data = await revalidationResponse.json();

        if (!revalidationResponse.ok) {
            return NextResponse.json(
                {
                    error: "Revalidation request failed",
                    details: data,
                },
                { status: revalidationResponse.status }
            );
        }

        // HQ answers 200 with success:false for e.g. an invalid coupon —
        // surface its message instead of mapping the empty data payload.
        if (data.success === false) {
            return NextResponse.json(
                {
                    success: false,
                    error:
                        data.errors?.error_message ||
                        "Revalidation request failed",
                    errors: data.errors ?? {},
                },
                { status: 400 }
            );
        }

        // With a coupon, HQ returns selected_additional_charges instead of
        // additional_charges — take whichever is present.
        const hqCharges =
            data.data.additional_charges ??
            data.data.selected_additional_charges ??
            [];

        const additionalChargesDetails = hqCharges.map((charge: any) => {
            // HQ totals are quantity-adjusted (GPS qty 2 -> 240.00). Normalize
            // back to per-unit so the UI can multiply by the user's quantity.
            const selectedQuantity = Number(charge.selected_quantity) || 1;

            const perUnit = (amount: string) =>
                selectedQuantity > 1
                    ? (parseFloat(amount) / selectedQuantity).toFixed(2)
                    : amount;

            return {
                id: charge.id,

                additionalChargeCategory: {
                    id: charge.additional_charge_category.id,
                    label: {
                        en: charge.additional_charge_category.label.en,
                    },
                },

                label: charge.label,
                mandatory: charge.mandatory,
                selected: charge.selected,
                shortDescription: charge.short_description,
                selectionType: charge.selection_type,
                chargeType: charge.charge_type,

                maxQuantity:
                    charge.dropdown_options &&
                        Object.keys(charge.dropdown_options).length > 0
                        ? Object.keys(charge.dropdown_options).length
                        : null,

                basePrice: {
                    withTaxes: {
                        currency: charge.base_price_with_taxes.currency,
                        amount: charge.base_price_with_taxes.amount,
                    },

                    withoutTaxes: {
                        currency: charge.base_price.currency,
                        amount: charge.base_price.amount,
                    },
                },

                totalPrice: {
                    withTaxes: {
                        currency: charge.total_price_with_taxes.currency,
                        amount: perUnit(charge.total_price_with_taxes.amount),
                    },

                    withoutTaxes: {
                        currency: charge.total_price.currency,
                        amount: perUnit(charge.total_price.amount),
                    },
                },
            };
        });

        // Discounts applied by the coupon (e.g. "Testing Discount")
        const discounts = (data.data.applicable_discounts ?? []).map(
            (discount: any) => ({
                name: discount.name,
                amount: {
                    currency: discount.discounted_amount.currency,
                    amount: discount.discounted_amount.amount,
                },
            })
        );

        const taxesDetails = (data.data.applicable_taxes ?? []).map(
            (tax: any) => ({
                name: tax.name,
                basePrice: tax.base_price,
                chargeType: tax.charge_type,
                totalAmount: {
                    currency: tax.total_amount.currency,
                    amount: tax.total_amount.amount
                }
            })
        );

        const whitelistedRows = await db
            .select({ categoryId: whitelistPackageCategories.categoryId })
            .from(whitelistPackageCategories)
            .where(ne(whitelistPackageCategories.whitelistInactive, true));

        const whitelistedCategoryIds = new Set(
            whitelistedRows.map((row) => Number(row.categoryId))
        );

        const filteredAdditionalChargesDetails = additionalChargesDetails.filter(
            (charge: any) =>
                whitelistedCategoryIds.has(charge.additionalChargeCategory.id)
        );

        // Revalidated vehicle price for the reservation
        const vehicleClassPrice = data.data.selected_vehicle_class?.price;

        const vehiclePrice = vehicleClassPrice
            ? {
                withTaxes: {
                    currency: vehicleClassPrice.base_price_with_taxes.currency,
                    amount: vehicleClassPrice.base_price_with_taxes.amount,
                },
                withoutTaxes: {
                    currency: vehicleClassPrice.base_price.currency,
                    amount: vehicleClassPrice.base_price.amount,
                },
            }
            : null;

        return NextResponse.json(
            {
                success: true,
                vehiclePrice,
                additionalChargesDetails: filteredAdditionalChargesDetails,
                taxesDetails,
                discounts,
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Reservation API Error whilist revalidating Prices:", error);

        return NextResponse.json(
            {
                success: false,
                error: "Request Failed",
            },
            { status: 500 }
        );
    }
}

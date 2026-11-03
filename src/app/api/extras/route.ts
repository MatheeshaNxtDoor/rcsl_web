import { NextRequest, NextResponse } from "next/server";
import { ne } from "drizzle-orm";
import { db } from "@/db/index";
import { whitelistPackageCategories } from "@/db/schema";

type AdditionalCharges = {
    id: number;
    additionalChargeCategory: {
        id: number;
        label: {
            en: string
        }
    }
    label: string;
    mandatory: boolean;
    selected: boolean;
    shortDescription: string;
    selectionType: string;
    chargeType: string;
    imageUrl: string;
    basePrice: {
        withTaxes: {
            currency: string;
            amount: string;
        },
        withoutTaxes: {
            currency: string;
            amount: string;
        }

    };
    totalPrice: {
        withTaxes: {
            currency: string;
            amount: string;
        },
        withoutTaxes: {
            currency: string;
            amount: string;
        }

    };
}

type taxes = {
    taxes: {
        name: string;
        basePrice: string;
        chargeType: string;
        totalAmount: {
            currency: string;
            amount: string;
        }

    }
}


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

        const extrasResponse = await fetch(
            `${process.env.RESERVATION_API_URL}/car-rental/reservations/additional-charges?${params.toString()}`,
            {
                method: "GET",
                headers: {
                    Authorization: `Basic ${process.env.RESERVATION_API_KEY}`
                },
            }
        );

        const data = await extrasResponse.json();

        const additionalCharges = data.data.additional_charges;

        const additionalChargesDetails = data.data.additional_charges.map(
            (charge: any) => ({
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
                imageUrl: charge.image ?? null,

                // Max selectable quantity = number of dropdown options HQ offers
                // (e.g. Baby Seat 18_1..18_4 -> 4). Null when HQ offers no dropdown.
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
                        amount: charge.total_price_with_taxes.amount,
                    },

                    withoutTaxes: {
                        currency: charge.total_price.currency,
                        amount: charge.total_price.amount,
                    },
                },
            })
        );

        const taxesDetails = data.data.applicable_taxes.map(
            (tax: any) => ({
                name: tax.name,
                basePrice: tax.base_price,
                chargeType: tax.charge_type,
                totalAmount: {
                    currency: tax.total_amount.currency,
                    amount: tax.total_amount.amount
                }
            })
        )

        const whitelistedRows = await db
            .select({ categoryId: whitelistPackageCategories.categoryId })
            .from(whitelistPackageCategories)
            .where(ne(whitelistPackageCategories.whitelistInactive, true));

        const whitelistedCategoryIds = new Set(
            whitelistedRows.map((row) => Number(row.categoryId))
        );

        const filteredAdditionalChargesDetails = additionalChargesDetails.filter(
            (charge: AdditionalCharges) =>
                whitelistedCategoryIds.has(charge.additionalChargeCategory.id)
        );

        return NextResponse.json(
            {
                success: true,
                additionalChargesDetails: filteredAdditionalChargesDetails,
                taxesDetails,
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Reservation API Error whilist obtaining Additional Charges:", error);

        return NextResponse.json(
            {
                success: false,
                error: "Request Failed",
            },
            { status: 500 }
        )
    }
}
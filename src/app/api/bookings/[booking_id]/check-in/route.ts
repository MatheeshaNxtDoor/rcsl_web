import * as React from "react";
import { NextRequest, NextResponse } from "next/server";
import { eq, desc, sql } from "drizzle-orm";

import { db } from "@/db/index";
import {
    billingAddresses,
    bookings,
    customerProfiles,
    neonAuthUsers,
    onlineCheckInDocuments,
    onlineCheckIns,
    savedCarts,
} from "@/db/schema";
import AdminNewCheckinNotification from "@/components/email-templates/AdminNewCheckinNotification";
import { getBaseUrl, sendAdminNotification } from "@/lib/email/admin-notifications";

const HQ_URL = process.env.RESERVATION_API_URL!;
const HQ_KEY = process.env.RESERVATION_API_KEY!;

const UUID_RE =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Mapping document types to expected short names for HQ file naming
const DOC_TYPE_PREFIX: Record<string, string> = {
    drivers_license_front: "licensefront",
    drivers_license_back: "licenseback",
    international_driving_permit: "idp",
    passport_copy: "passport",
    photograph: "photograph",
};

/**
 * POST /api/bookings/[booking_id]/check-in
 *
 * 1. Finds the booking, cart, and customer profile to retrieve customer's HQ ID.
 * 2. Finds or creates an onlineCheckIns record for this booking.
 * 3. Loops through each uploaded document, calls HQ API:
 *    POST {{Env}}/files/upload (multipart/form-data)
 *    - item_type: contacts.3
 *    - item_id: customer's HQ ID
 *    - file: the binary document
 *    - filename: {doctype}_RES_{bookingHqId}_RAN_{randomNumbers} (e.g. licensefront_RES_5_RAN_5463)
 *    - field_id: 252
 * 4. On each successful upload, records document in onlineCheckInDocuments.
 */
export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ booking_id: string }> }
) {
    try {
        const { booking_id } = await params;

        if (!UUID_RE.test(booking_id)) {
            return NextResponse.json(
                { success: false, error: "Booking not found" },
                { status: 404 }
            );
        }

        // 1. Find customer and booking details
        const [row] = await db
            .select({
                booking: bookings,
                cart: savedCarts,
                customerProfile: customerProfiles,
                user: neonAuthUsers,
            })
            .from(bookings)
            .innerJoin(savedCarts, eq(bookings.cartId, savedCarts.id))
            .innerJoin(
                customerProfiles,
                eq(savedCarts.customerId, customerProfiles.id)
            )
            .leftJoin(
                neonAuthUsers,
                sql`${customerProfiles.authUserId} = ${neonAuthUsers.id}::text`
            )
            .where(eq(bookings.id, booking_id))
            .limit(1);

        if (!row) {
            return NextResponse.json(
                { success: false, error: "Booking or customer profile not found" },
                { status: 404 }
            );
        }

        const customerHqId = row.customerProfile.hq_id;
        if (!customerHqId) {
            return NextResponse.json(
                {
                    success: false,
                    error: "Customer profile is missing an associated HQ customer ID",
                },
                { status: 400 }
            );
        }

        // 2. Parse uploaded documents from request
        const formData = await request.formData();
        const rawFiles = formData.getAll("files");
        const rawTypes = formData.getAll("documentTypes");

        const itemsToUpload: Array<{ file: File; documentType: string }> = [];

        for (let i = 0; i < rawFiles.length; i++) {
            const file = rawFiles[i];
            const docType = String(rawTypes[i] || "unknown");
            if (file instanceof File && file.size > 0) {
                itemsToUpload.push({ file, documentType: docType });
            }
        }

        if (itemsToUpload.length === 0) {
            return NextResponse.json(
                { success: false, error: "At least one document is required for check-in" },
                { status: 400 }
            );
        }

        // Save or update customer Home Address if submitted
        const formAddress = formData.get("address") ? String(formData.get("address")).trim() : null;
        const formAddressSecondary = formData.get("addressSecondary") ? String(formData.get("addressSecondary")).trim() : null;
        const formCity = formData.get("city") ? String(formData.get("city")).trim() : null;
        const formState = formData.get("state") ? String(formData.get("state")).trim() : null;
        const formZip = formData.get("zip") ? String(formData.get("zip")).trim() : null;
        const formCountry = formData.get("country") ? String(formData.get("country")).trim().toLowerCase() : null;

        if (formAddress && formCity && formState && formZip && formCountry) {
            try {
                const addressValues = {
                    address: formAddress,
                    addressSecondary: formAddressSecondary || null,
                    city: formCity,
                    state: formState,
                    zip: formZip,
                    country: formCountry,
                };

                const [existingAddr] = await db
                    .select({ id: billingAddresses.id })
                    .from(billingAddresses)
                    .where(eq(billingAddresses.customerId, row.customerProfile.id))
                    .orderBy(desc(billingAddresses.createdAt))
                    .limit(1);

                if (existingAddr) {
                    await db
                        .update(billingAddresses)
                        .set(addressValues)
                        .where(eq(billingAddresses.id, existingAddr.id));
                } else {
                    await db
                        .insert(billingAddresses)
                        .values({
                            customerId: row.customerProfile.id,
                            ...addressValues,
                        });
                }

                if (customerHqId) {
                    const hqAddrData = new FormData();
                    hqAddrData.append("street", [formAddress, formAddressSecondary].filter(Boolean).join(", "));
                    hqAddrData.append("city", formCity);
                    hqAddrData.append("state", formState);
                    hqAddrData.append("zip", formZip);
                    hqAddrData.append("country", formCountry);
                    hqAddrData.append("field_62", formCountry);

                    await fetch(`${HQ_URL}/contacts/categories/3/contacts/${customerHqId}`, {
                        method: "PUT",
                        headers: { "api-key": HQ_KEY },
                        body: hqAddrData,
                    }).catch((err) => console.error("HQ address update error in check-in:", err));
                }
            } catch (addrErr) {
                console.error("Error saving address during check-in:", addrErr);
            }
        }

        // 3. Find or create an onlineCheckIns record for this booking
        let [checkIn] = await db
            .select()
            .from(onlineCheckIns)
            .where(eq(onlineCheckIns.bookingId, row.booking.id))
            .limit(1);

        if (!checkIn) {
            const [newCheckIn] = await db
                .insert(onlineCheckIns)
                .values({
                    bookingId: row.booking.id,
                    status: "pending",
                })
                .returning();
            checkIn = newCheckIn;
        }

        const bookingHqId = row.booking.hq_id
            ? String(row.booking.hq_id)
            : String(customerHqId);

        const uploadedResults = [];

        // 4. Upload each file to HQ API
        for (const item of itemsToUpload) {
            const docType = item.documentType;
            const file = item.file;

            // Generate filename: docType_RES_{HqId}_RAN_{RandomNumbers}
            // Example: licensefront_RES_5_RAN_5463
            const prefix =
                DOC_TYPE_PREFIX[docType] ||
                docType.toLowerCase().replace(/[^a-z0-9]/g, "");
            const randomNum = Math.floor(1000 + Math.random() * 9000);
            const filename = `${prefix}_RES_${bookingHqId}_RAN_${randomNum}`;

            const hqFormData = new FormData();
            hqFormData.append("item_type", "contacts.3");
            hqFormData.append("item_id", String(customerHqId));
            hqFormData.append("file", file, file.name);
            hqFormData.append("filename", filename);
            hqFormData.append("field_id", "252");

            const hqResponse = await fetch(`${HQ_URL}/files/upload`, {
                method: "POST",
                headers: {
                    Authorization: `Basic ${HQ_KEY}`,
                },
                body: hqFormData,
            });

            if (!hqResponse.ok) {
                const errorText = await hqResponse.text();
                console.error(`HQ file upload failed for ${docType}:`, hqResponse.status, errorText);
                return NextResponse.json(
                    {
                        success: false,
                        error: `External file upload failed for ${docType}`,
                        details: errorText,
                    },
                    { status: 502 }
                );
            }

            const hqData = await hqResponse.json();
            const hqFileId = hqData?.data?.id ?? hqData?.id;
            const publicLink = hqData?.data?.public_link ?? hqData?.public_link ?? null;

            if (!hqFileId) {
                console.error(`HQ returned response without file ID:`, hqData);
                return NextResponse.json(
                    {
                        success: false,
                        error: `External upload succeeded but did not return a file ID for ${docType}`,
                    },
                    { status: 502 }
                );
            }

            // Create record in onlineCheckInDocuments
            const [createdDoc] = await db
                .insert(onlineCheckInDocuments)
                .values({
                    onlineCheckInId: checkIn.id,
                    documentType: docType,
                    hqId: String(hqFileId),
                    publicLink: publicLink ? String(publicLink) : null,
                    status: "pending",
                })
                .returning();

            uploadedResults.push({
                documentType: docType,
                hqId: hqFileId,
                publicLink,
                recordId: createdDoc.id,
            });
        }

        // 5. Notify all admins in the database via email
        const bookingNumber = row.booking.bookingNumber || row.booking.id;
        const customerName = [
            row.customerProfile.firstName,
            row.customerProfile.lastName,
        ]
            .filter(Boolean)
            .join(" ");

        const baseUrl = getBaseUrl(request.nextUrl.origin);
        const reviewUrl = `${baseUrl}/en/admin/check-ins`;

        await sendAdminNotification({
            subject: `New online check-in request for booking ${bookingNumber}`,
            react: React.createElement(AdminNewCheckinNotification, {
                bookingNumber,
                customerName,
                customerEmail: row.user?.email,
                customerPhone: row.customerProfile.phone,
                documentCount: uploadedResults.length,
                reviewUrl,
            }),
        });

        return NextResponse.json(
            {
                success: true,
                message: "Documents uploaded and check-in processed successfully",
                checkInId: checkIn.id,
                uploadedDocuments: uploadedResults,
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error processing online check-in upload:", error);
        return NextResponse.json(
            { success: false, error: "Internal server error" },
            { status: 500 }
        );
    }
}

/**
 * GET /api/bookings/[booking_id]/check-in
 *
 * Retrieves the existing online check-in record and all uploaded documents
 * with their approval/rejection status, rejected reason, and public links.
 */
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ booking_id: string }> }
) {
    try {
        const { booking_id } = await params;

        if (!UUID_RE.test(booking_id)) {
            return NextResponse.json(
                { success: false, error: "Booking not found" },
                { status: 404 }
            );
        }

        const [checkIn] = await db
            .select()
            .from(onlineCheckIns)
            .where(eq(onlineCheckIns.bookingId, booking_id))
            .limit(1);

        if (!checkIn) {
            return NextResponse.json(
                {
                    success: true,
                    exists: false,
                    checkIn: null,
                    documents: [],
                },
                { status: 200 }
            );
        }

        const documents = await db
            .select()
            .from(onlineCheckInDocuments)
            .where(eq(onlineCheckInDocuments.onlineCheckInId, checkIn.id))
            .orderBy(desc(onlineCheckInDocuments.createdAt));

        return NextResponse.json(
            {
                success: true,
                exists: true,
                checkIn: {
                    id: checkIn.id,
                    status: checkIn.status,
                    createdAt: checkIn.createdAt,
                },
                documents: documents.map((doc) => ({
                    id: doc.id,
                    documentType: doc.documentType,
                    hqId: doc.hqId,
                    publicLink: doc.publicLink,
                    status: doc.status,
                    rejectedReason: doc.rejectedReason,
                    approvedAt: doc.approvedAt,
                    rejectedAt: doc.rejectedAt,
                    createdAt: doc.createdAt,
                    updatedAt: doc.updatedAt,
                })),
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error fetching check-in documents:", error);
        return NextResponse.json(
            { success: false, error: "Failed to fetch check-in data" },
            { status: 500 }
        );
    }
}


import { db } from "@/db/index";
import { eq, inArray } from "drizzle-orm";
import { onlineCheckInDocuments } from "@/db/schema";
import { after, NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
    let body: unknown;

    try {
        body = await request.json();
    } catch (error) {
        console.error("Webhook parsing error:", error);

        return NextResponse.json(
            { error: "Invalid Webhook Payload" },
            { status: 400 },
        );

    }

    after(async () => {
        try {
            await processFile(body);
        } catch (error) {
            console.error("Background file processing failed:", error);
        }
    });

    return NextResponse.json(
        {
            received: true,
            message: "File webhook accepted",
        },
        { status: 200 },
    );
}

async function deleteFile(id: number) {
    const findFile = await db
        .select({
            uploadedFileId: onlineCheckInDocuments.id,
        })
        .from(onlineCheckInDocuments)
        .where(eq(onlineCheckInDocuments.hqId, String(id)));

    if (findFile.length === 0) {
        console.log("No matching files found", {
            fileId: id,
        });
        return;
    }

    await db
        .delete(onlineCheckInDocuments)
        .where(eq(onlineCheckInDocuments.hqId, String(id)));

    console.log("File deleted successfully", {
        fileId: id,
        bookingId: findFile[0].uploadedFileId,
    });
}


async function processFile(body: any) {
    try {
        const action = body?.action;
        const id = Number(body?.data?.id);

        if (!Number.isInteger(id) || id <= 0) {
            return NextResponse.json(
                { error: "Missing or Invalid File Id" },
                { status: 400 },
            );
        }

        if (action === "deleted") {
            await deleteFile(id);

            return NextResponse.json(
                { message: "File Deleted", fileId: id },
                { status: 200 },
            );
        }
    } catch (error) {
        console.error("File webhook Error:", error);

        return NextResponse.json(
            { error: "Failed to process File" },
            { status: 500 },
        )
    }
}
import { NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { db } from "@/db/index";
import { packages, packageFeatures } from "@/db/schema";

export async function GET() {
    try {
        const packageRows = await db
            .select()
            .from(packages)
            .orderBy(asc(packages.packageId));

        const featureRows = await db
            .select()
            .from(packageFeatures)
            .orderBy(asc(packageFeatures.createdAt));

        const packagesWithFeatures = packageRows.map((pkg) => ({
            id: pkg.id,
            packageKey: pkg.packageKey,
            packageId: Number(pkg.packageId),
            features: featureRows
                .filter((feature) => feature.packageId === pkg.id)
                .map((feature) => ({
                    id: feature.id,
                    name: feature.featureName,
                    description: feature.featureDescription,
                })),
        }));

        return NextResponse.json(
            {
                success: true,
                packages: packagesWithFeatures,
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error whilist obtaining Packages:", error);

        return NextResponse.json(
            {
                success: false,
                error: "Request Failed",
            },
            { status: 500 }
        );
    }
}

import { NextRequest, NextResponse } from "next/server";

const HQ_URL = process.env.RESERVATION_API_URL!;
const HQ_KEY = process.env.RESERVATION_API_KEY!;

type Money = {
  currency?: string;
  currency_icon?: string;
  amount?: string;
  usd_amount?: string;
  amount_for_display?: string;
};

type OtaVehicle = {
  status?: string;
  name?: string;
  sippCode?: string;
  vehicle_class_id: number;
  seats?: number;
  bags?: number;
  doors?: number;
  manualTransmission?: boolean;
  airConditioning?: boolean;
  engineType?: string;
  totalValue?: Money;
  price?: {
    total_days?: number;
    base_price?: Money;
    base_price_with_taxes?: Money;
    details?: {
      days?: number;
      base_daily_price?: Money;
      base_daily_price_with_taxes?: Money;
      daily_price?: Money;
    }[];
  };
  distance_limits?: {
    distance_limit_per_day?: number;
    distance_extra_price?: Money;
  };
  age_ranges?: {
    youngest_age_driver?: string | number;
  };
};

type OtaApiResponse = {
  data?: OtaVehicle[];
};

type FleetVehicleClass = {
  id?: number;
  public_image_link?: string;
  features?: {
    label?: string;
    label_for_website?:
      | {
          en?: string;
          es?: string;
          pt?: string;
          [key: string]: string | undefined;
        }
      | string
      | null;
  }[];
};

type FleetClassesResponse = {
  fleets_vehicle_classes?: FleetVehicleClass[];
};

// Matches feature labels like "premium_security_deposit_150"
const SECURITY_DEPOSIT_PATTERN = /^(.+)_security_deposit_(\d+(?:\.\d+)?)$/i;

function parseSecurityDeposits(
  features: { label?: string }[] | undefined
): Record<string, number> {
  const deposits: Record<string, number> = {};

  for (const feature of features ?? []) {
    const match = feature?.label?.match(SECURITY_DEPOSIT_PATTERN);
    if (match) {
      deposits[match[1].toLowerCase()] = Number(match[2]);
    }
  }

  return deposits;
}

const VALID_CAR_CATEGORIES = new Set<string>([
  "minivan",
  "people_carrier",
  "premium",
  "suvs",
  "medium_cars",
  "small_cars",
]);

const CATEGORY_MAP: Record<string, string> = {
  minivan: "minivan",
  minivans: "minivan",
  "mini van": "minivan",
  "mini vans": "minivan",
  people_carrier: "people_carrier",
  "people carrier": "people_carrier",
  van: "people_carrier",
  vans: "people_carrier",
  premium: "premium",
  suvs: "suvs",
  suv: "suvs",
  medium_cars: "medium_cars",
  medium_car: "medium_cars",
  "medium cars": "medium_cars",
  "medium car": "medium_cars",
  station_wagon: "medium_cars",
  station_wagons: "medium_cars",
  small_cars: "small_cars",
  small_car: "small_cars",
  "small cars": "small_cars",
  "small car": "small_cars",
  city_cars: "small_cars",
  city_car: "small_cars",
};

function parseCarCategory(
  features:
    | {
        label?: string;
        label_for_website?:
          | {
              en?: string;
              [key: string]: string | undefined;
            }
          | string
          | null;
      }[]
    | undefined
): string | null {
  for (const feature of features ?? []) {
    let websiteVal = "";
    if (
      typeof feature?.label_for_website === "object" &&
      feature?.label_for_website !== null
    ) {
      websiteVal = feature.label_for_website.en ?? "";
    } else if (typeof feature?.label_for_website === "string") {
      websiteVal = feature.label_for_website;
    }

    const normalizedWebsite = websiteVal.trim().toLowerCase();
    if (normalizedWebsite) {
      if (VALID_CAR_CATEGORIES.has(normalizedWebsite)) {
        return normalizedWebsite;
      }
      if (CATEGORY_MAP[normalizedWebsite]) {
        return CATEGORY_MAP[normalizedWebsite];
      }
    }

    const normalizedLabel = (feature?.label ?? "").trim().toLowerCase();
    if (normalizedLabel) {
      if (VALID_CAR_CATEGORIES.has(normalizedLabel)) {
        return normalizedLabel;
      }
      if (CATEGORY_MAP[normalizedLabel]) {
        return CATEGORY_MAP[normalizedLabel];
      }
    }
  }

  return null;
}

function mapFuelType(
  engineType: string | undefined,
  sippCode: string | undefined
): "petrol" | "diesel" | "electric" | "hybrid" {
  /*
   * The 4th SIPP letter is the ACRISS fuel indicator and is more reliable
   * than engineType (the API reports "gasoline" for every vehicle).
   */
  const fuelLetter = sippCode?.[3]?.toUpperCase();

  if (fuelLetter === "H" || fuelLetter === "I") return "hybrid";
  if (fuelLetter === "D" || fuelLetter === "Q") return "diesel";
  if (fuelLetter === "E" || fuelLetter === "C") return "electric";

  switch (engineType?.toLowerCase()) {
    case "diesel":
      return "diesel";

    case "electric":
    case "electricity":
      return "electric";

    case "hybrid":
      return "hybrid";

    default:
      return "petrol";
  }
}

function stripOrSimilar(vehicleName: string): string {
  return vehicleName
    .replace(/\s+or\s+similar\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * POST /api/booking/modification/vehicles
 *
 * Vehicle list for the booking modification flow. Unlike /api/vehicles
 * (which starts a new reservation session), this merges the full fleet
 * vehicle-classes catalogue with the OTA availability response, so the
 * currently booked vehicle is always listed — marked with its
 * availability status for the chosen dates.
 */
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
    } = body;

    if (
      !pick_up_date ||
      !drop_off_date ||
      !pick_up_time ||
      !drop_off_time ||
      !pick_up_location ||
      !drop_off_location
    ) {
      return NextResponse.json(
        { error: "Missing required reservation fields" },
        { status: 400 }
      );
    }

    /*
     * First request:
     * GET /fleets/vehicle-classes — the full catalogue, supplying images
     * and security-deposit features for every class.
     */
    const fleetResponse = await fetch(
      `${HQ_URL}/fleets/vehicle-classes`,
      {
        headers: {
          Authorization: `Basic ${HQ_KEY}`,
          Accept: "application/json",
        },
        cache: "no-store",
      }
    );

    const fleetData = (await fleetResponse
      .json()
      .catch(() => null)) as FleetClassesResponse | null;

    if (!fleetResponse.ok) {
      return NextResponse.json(
        {
          error: "Fleet vehicle classes request failed",
        },
        { status: 502 }
      );
    }

    const classInfoByClassId = new Map<
      number,
      {
        image: string;
        securityDeposits: Record<string, number>;
        category: string | null;
      }
    >();

    for (const fleetClass of fleetData?.fleets_vehicle_classes ?? []) {
      if (fleetClass?.id == null) continue;

      classInfoByClassId.set(fleetClass.id, {
        image: fleetClass.public_image_link ?? "",
        securityDeposits: parseSecurityDeposits(fleetClass.features),
        category: parseCarCategory(fleetClass.features),
      });
    }

    /*
     * Second request:
     * GET /car-rental/ota/availability — per-class availability status
     * and pricing for the chosen dates and locations. The response
     * includes unavailable classes too, with their prices.
     */
    const params = new URLSearchParams({
      pick_up_date: `${pick_up_date} ${pick_up_time}`,
      return_date: `${drop_off_date} ${drop_off_time}`,
      pick_up_location_id: String(pick_up_location),
      return_location_id: String(drop_off_location),
      branch_id: "1",
    });

    const otaResponse = await fetch(
      `${HQ_URL}/car-rental/ota/availability?${params.toString()}`,
      {
        method: "GET",
        headers: {
          Authorization: `Basic ${HQ_KEY}`,
          Accept: "application/vnd.api.v2+json",
        },
        cache: "no-store",
      }
    );

    const otaData = (await otaResponse
      .json()
      .catch(() => null)) as OtaApiResponse | null;

    if (!otaResponse.ok) {
      return NextResponse.json(
        { error: "OTA availability request failed" },
        { status: 502 }
      );
    }

    const otaVehicles = Array.isArray(otaData?.data) ? otaData.data : [];

    const vehicles = otaVehicles.map((v) => {
      const classInfo = classInfoByClassId.get(v.vehicle_class_id);

      return {
        id: Number(v.vehicle_class_id),
        name: stripOrSimilar(v.name ?? ""),
        sippCode: v.sippCode ?? "",
        imageUrl: classInfo?.image ?? "",
        // Base daily price of the FIRST day only
        baseDailyPrice: Number(
          v.price?.details?.[0]?.base_daily_price?.amount ?? 0
        ),
        totalPrice: Number(v.totalValue?.amount ?? 0),
        // Total for the whole rental excluding taxes
        totalPriceWithoutTaxes: Number(v.price?.base_price?.amount ?? 0),
        airConditioning: Boolean(v.airConditioning),
        doors: Number(v.doors ?? 0),
        seats: Number(v.seats ?? 0),
        luggageCapacity: Number(v.bags ?? 0),
        // manualTransmission === false means the car is automatic
        transmission: v.manualTransmission ? ("manual" as const) : ("automatic" as const),
        fuelType: mapFuelType(v.engineType, v.sippCode),
        minimumDriverAge: Number(v.age_ranges?.youngest_age_driver ?? 0),
        dailyDistanceLimit: Number(
          v.distance_limits?.distance_limit_per_day ?? 0
        ),
        distance_extra_price: Number(
          v.distance_limits?.distance_extra_price?.amount ?? 0
        ),
        security_deposits: classInfo?.securityDeposits ?? {},
        category: classInfo?.category ?? null,
        // Unavailable vehicles keep their pricing but can't be selected.
        available: String(v.status ?? "").toLowerCase() !== "unavailable",
      };
    });

    return NextResponse.json(
      {
        success: true,
        vehicles,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Modification vehicles API error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Request failed",
      },
      { status: 500 }
    );
  }
}

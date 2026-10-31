import { NextRequest, NextResponse } from "next/server";

type Money = {
  currency: string;
  currency_icon: string;
  amount: string;
  usd_amount: string;
  amount_for_display: string;
};

type OtaVehicle = {
  status: string;
  name: string;
  sippCode: string;
  vehicle_class_id: number;
  seats: number;
  bags: number;
  doors: number;
  manualTransmission: boolean;
  airConditioning: boolean;
  engineType: string;
  totalValue: Money;
  price: {
    total_days: number;
    base_price: Money;
    base_price_with_taxes: Money;
    details: {
      days: number;
      base_daily_price: Money;
      base_daily_price_with_taxes: Money;
      daily_price: Money;
    }[];
  };
  distance_limits: {
    distance_limit_per_day: number;
    distance_extra_price: Money;
  };
  age_ranges: {
    youngest_age_driver: string | number;
  };
};

type VehiclesApiResponse = {
  data?: {
    applicable_classes?: {
      vehicle_class_id: number;
      availability?: {
        quantity?: number;
        recommended?: boolean;
      }
      vehicle_class?: {
        label?: string;
        image?: string;
        features?: {
          label?: string;
        }[];
      };
    }[];
  };
};

type OtaApiResponse = {
  data?: OtaVehicle[];
};

type Vehicle = {
  id: number;
  name: string;
  sippCode: string;
  imageUrl: string;
  baseDailyPrice: number;
  totalPrice: number;
  totalPriceWithoutTaxes: number;
  airConditioning: boolean;
  doors: number;
  seats: number;
  luggageCapacity: number;
  transmission: "manual" | "automatic";
  fuelType: "petrol" | "diesel" | "electric" | "hybrid";
  minimumDriverAge: number;
  dailyDistanceLimit: number;
  distance_extra_price: number;
  quantity: number;
  recommended: boolean;
  security_deposits: Record<string, number>;
};

function mapFuelType(
  engineType: string | undefined,
  sippCode: string | undefined
): Vehicle["fuelType"] {
  /*
   * The 4th SIPP letter is the ACRISS fuel indicator and is more reliable
   * than engineType (the API reports "gasoline" for every vehicle,
   * including the diesel Prado and the hybrid Axio).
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
      // "gasoline" and anything unknown defaults to petrol
      return "petrol";
  }
}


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



function stripOrSimilar(vehicleName: string): string {
  return vehicleName
    .replace(/\s+or\s+similar\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}



function mapVehicles(
  vehiclesData: VehiclesApiResponse,
  otaData: OtaApiResponse
): Vehicle[] {
  const applicableClasses = vehiclesData?.data?.applicable_classes ?? [];
  const otaVehicles = Array.isArray(otaData?.data) ? otaData.data : [];

  const classInfoByClassId = new Map<
    number,
    { image: string; securityDeposits: Record<string, number>; quantity: number; recommended: boolean }
  >();

  for (const cls of applicableClasses) {
    if (cls?.vehicle_class_id == null) continue;

    classInfoByClassId.set(cls.vehicle_class_id, {
      image: cls.vehicle_class?.image ?? "",
      securityDeposits: parseSecurityDeposits(cls.vehicle_class?.features),
      quantity: Number(cls.availability?.quantity ?? 0),
      recommended: Boolean(cls.availability?.recommended ?? false),
    });
  }

  return otaVehicles.map((v) => {
    const classInfo = classInfoByClassId.get(v.vehicle_class_id);

    return {
      id: Number(v.vehicle_class_id),
      name: stripOrSimilar(v.name ?? ""),
      sippCode: v.sippCode ?? "",
      imageUrl: classInfo?.image ?? "",
      // Base daily price of the FIRST day only
      baseDailyPrice: Number(v.price?.details?.[0]?.base_daily_price?.amount ?? 0),
      totalPrice: Number(v.totalValue?.amount ?? 0),
      // Total for the whole rental excluding taxes
      totalPriceWithoutTaxes: Number(v.price?.base_price?.amount ?? 0),
      airConditioning: Boolean(v.airConditioning),
      doors: Number(v.doors ?? 0),
      seats: Number(v.seats ?? 0),
      luggageCapacity: Number(v.bags ?? 0),
      // manualTransmission === false means the car is automatic
      transmission: v.manualTransmission ? "manual" : "automatic",
      fuelType: mapFuelType(v.engineType, v.sippCode),
      minimumDriverAge: Number(v.age_ranges?.youngest_age_driver ?? 0),
      dailyDistanceLimit: Number(v.distance_limits?.distance_limit_per_day ?? 0),
      security_deposits: classInfo?.securityDeposits ?? {},
      quantity: Number(classInfo?.quantity ?? 0),
      recommended: Boolean(classInfo?.recommended ?? false),
      distance_extra_price: Number(v.distance_limits?.distance_extra_price?.amount ?? 0),
    };
  });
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
      limited_mileage,
    } = body;

    // Validate required values
    if (
      !pick_up_date ||
      !drop_off_date ||
      !pick_up_time ||
      !drop_off_time ||
      !pick_up_location ||
      !drop_off_location
    ) {
      return NextResponse.json(
        {
          error: "Missing required reservation fields",
        },
        { status: 400 }
      );
    }

    /*
     * First request:
     * POST /car-rental/reservations/dates
     */
    const formData = new FormData();

    formData.append("pick_up_date", String(pick_up_date));
    formData.append("return_date", String(drop_off_date));
    formData.append("pick_up_time", String(pick_up_time));
    formData.append("return_time", String(drop_off_time));
    formData.append("pick_up_location", String(pick_up_location));
    formData.append("return_location", String(drop_off_location));
    formData.append("brand_id", "1");
    if (limited_mileage === true) {
      formData.append("rate_code", String(process.env.LIMITED_MILEAGE_CODE));
    }

    const vehiclesResponse = await fetch(
      `${process.env.RESERVATION_API_URL}/car-rental/reservations/dates`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${process.env.RESERVATION_API_KEY}`,
          Accept: "application/json",
        },
        body: formData,
      }
    );

    const vehiclesText = await vehiclesResponse.text();

    let vehiclesData: unknown;

    try {
      vehiclesData = JSON.parse(vehiclesText);
    } catch {
      vehiclesData = vehiclesText;
    }

    if (!vehiclesResponse.ok) {
      return NextResponse.json(
        {
          error: "Vehicle reservation request failed",
          details: vehiclesData,
        },
        { status: vehiclesResponse.status }
      );
    }

    /*
     * Second request:
     * GET /car-rental/ota/availability
     */
    const params = new URLSearchParams({
      pick_up_date: `${pick_up_date} ${pick_up_time}`,
      return_date: `${drop_off_date} ${drop_off_time}`,
      pick_up_location_id: String(pick_up_location),
      return_location_id: String(drop_off_location),
      branch_id: "1",
    });

    if (limited_mileage === true) {
      params.set("rate_code", String(process.env.LIMITED_MILEAGE_CODE));
    }

    const otaResponse = await fetch(
      `${process.env.RESERVATION_API_URL}/car-rental/ota/availability?${params.toString()}`,
      {
        method: "GET",
        headers: {
          Authorization: `Basic ${process.env.RESERVATION_API_KEY}`,
          Accept: "application/vnd.api.v2+json",
        },
      }
    );

    const otaText = await otaResponse.text();

    let otaData: unknown;

    try {
      otaData = JSON.parse(otaText);
    } catch {
      otaData = otaText;
    }

    if (!otaResponse.ok) {
      return NextResponse.json(
        {
          error: "OTA availability request failed",
          details: otaData,
        },
        { status: otaResponse.status }
      );
    }

    /*
     * Return only the mapped Vehicle fields
     */
    const vehicles = mapVehicles(
      vehiclesData as VehiclesApiResponse,
      otaData as OtaApiResponse
    );

    return NextResponse.json(
      {
        success: true,
        vehicles,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Reservation API error:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Request failed",
      },
      { status: 500 }
    );
  }
}

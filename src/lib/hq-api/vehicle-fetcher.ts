/**
 * Server-only module.
 *
 * Reads RESERVATION_API_URL / RESERVATION_API_KEY from the server environment.
 * Never import this from a client component — call it from server components,
 * Route Handlers, or Server Actions instead (see get-vehicles-action.ts).
 */

import type { Vehicle } from "@/components/sections/Reservation/types";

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
  };
  age_ranges: {
    youngest_age_driver: string | number;
  };
};

type VehiclesApiResponse = {
  data?: {
    applicable_classes?: {
      vehicle_class_id: number;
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

export type VehicleSearchInput = {
  pickUpDate: string;
  dropOffDate: string;
  pickUpTime: string;
  dropOffTime: string;
  pickUpLocation: string;
  dropOffLocation: string;
};

export class VehicleFetchError extends Error {
  constructor(
    message: string,
    public status: number = 500,
    public details?: unknown,
  ) {
    super(message);
    this.name = "VehicleFetchError";
  }
}

function mapFuelType(
  engineType: string | undefined,
  sippCode: string | undefined,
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
  features: { label?: string }[] | undefined,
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
  otaData: OtaApiResponse,
): Vehicle[] {
  const applicableClasses = vehiclesData?.data?.applicable_classes ?? [];
  const otaVehicles = Array.isArray(otaData?.data) ? otaData.data : [];

  const classInfoByClassId = new Map<
    number,
    { image: string; securityDeposits: Record<string, number> }
  >();

  for (const cls of applicableClasses) {
    if (cls?.vehicle_class_id == null) continue;

    classInfoByClassId.set(cls.vehicle_class_id, {
      image: cls.vehicle_class?.image ?? "",
      securityDeposits: parseSecurityDeposits(cls.vehicle_class?.features),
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
    };
  });
}

async function parseJsonOrText(response: Response): Promise<unknown> {
  const text = await response.text();

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export async function getAvailableVehicles(
  input: VehicleSearchInput,
): Promise<Vehicle[]> {
  const {
    pickUpDate,
    dropOffDate,
    pickUpTime,
    dropOffTime,
    pickUpLocation,
    dropOffLocation,
  } = input;

  if (
    !pickUpDate ||
    !dropOffDate ||
    !pickUpTime ||
    !dropOffTime ||
    !pickUpLocation ||
    !dropOffLocation
  ) {
    throw new VehicleFetchError("Missing required reservation fields", 400);
  }

  /*
   * First request:
   * POST /car-rental/reservations/dates
   */
  const formData = new FormData();

  formData.append("pick_up_date", pickUpDate);
  formData.append("return_date", dropOffDate);
  formData.append("pick_up_time", pickUpTime);
  formData.append("return_time", dropOffTime);
  formData.append("pick_up_location", pickUpLocation);
  formData.append("return_location", dropOffLocation);
  formData.append("brand_id", "1");

  const vehiclesResponse = await fetch(
    `${process.env.RESERVATION_API_URL}/car-rental/reservations/dates`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${process.env.RESERVATION_API_KEY}`,
        Accept: "application/json",
      },
      body: formData,
    },
  );

  const vehiclesData = await parseJsonOrText(vehiclesResponse);

  if (!vehiclesResponse.ok) {
    throw new VehicleFetchError(
      "Vehicle reservation request failed",
      vehiclesResponse.status,
      vehiclesData,
    );
  }

  /*
   * Second request:
   * GET /car-rental/ota/availability
   */
  const params = new URLSearchParams({
    pick_up_date: `${pickUpDate} ${pickUpTime}`,
    return_date: `${dropOffDate} ${dropOffTime}`,
    pick_up_location_id: pickUpLocation,
    return_location_id: dropOffLocation,
    branch_id: "1",
  });

  const otaResponse = await fetch(
    `${process.env.RESERVATION_API_URL}/car-rental/ota/availability?${params.toString()}`,
    {
      method: "GET",
      headers: {
        Authorization: `Basic ${process.env.RESERVATION_API_KEY}`,
        Accept: "application/vnd.api.v2+json",
      },
    },
  );

  const otaData = await parseJsonOrText(otaResponse);

  if (!otaResponse.ok) {
    throw new VehicleFetchError(
      "OTA availability request failed",
      otaResponse.status,
      otaData,
    );
  }

  return mapVehicles(
    vehiclesData as VehiclesApiResponse,
    otaData as OtaApiResponse,
  );
}

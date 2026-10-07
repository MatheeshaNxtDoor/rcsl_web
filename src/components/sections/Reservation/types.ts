export type Transmission = "automatic" | "manual";

export type FuelType =
  | "petrol"
  | "diesel"
  | "electric"
  | "hybrid";

export type CarCategory =
  | "city_cars"
  | "station_wagon"
  | "suv"
  | "premium"
  | "vans"
  | "minivans";

export type Filters = {
  transmission: Transmission[];
  fuelType: FuelType[];
  luggage: number | null;
  carCategory: CarCategory[];
  minPricePerDay: number | null;
  maxPricePerDay: number | null;
  minSeats: number | null;
  maxSeats: number | null;
  distanceLimit:
    | "all"
    | "unlimited"
    | "per_day"
    | "per_week"
    | "per_month";
  minDistanceLimit: number | null;
  maxDistanceLimit: number | null;
  airConditioning: boolean;
};

export type Vehicle = {
  id: number;
  name: string;
  sippCode: string;
  imageUrl: string;
  baseDailyPrice: number;
  totalPrice: number;
  airConditioning: boolean;
  doors: number;
  seats: number;
  luggageCapacity: number;
  transmission: Transmission;
  fuelType: FuelType;
  minimumDriverAge: number;
  dailyDistanceLimit: number;
  security_deposits: Record<string, number>;
};

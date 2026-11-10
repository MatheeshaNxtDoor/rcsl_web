export type Transmission = "automatic" | "manual";

export type FuelType =
  | "petrol"
  | "diesel"
  | "electric"
  | "hybrid";

export type CarCategory =
  | "minivan"
  | "people_carrier"
  | "premium"
  | "suvs"
  | "medium_cars"
  | "small_cars";


export type PayableCurrencies =
  | "usd"
  | "sgd"
  | "nzd"
  | "jpy"
  | "gbp"
  | "eur"
  | "cad"
  | "aud";

export type PriceFilterType = "per_day" | "per_trip";

export type Filters = {
  transmission: Transmission[];
  fuelType: FuelType[];
  luggage: number | null;
  carCategory: CarCategory[];
  priceFilterType?: PriceFilterType;
  minPricePerDay: number | null;
  maxPricePerDay: number | null;
  minPricePerTrip?: number | null;
  maxPricePerTrip?: number | null;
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
  baseDailyPriceWithTaxes: number;
  totalPrice: number;
  /** Total rental price excluding taxes (OTA price.base_price). */
  totalPriceWithoutTaxes: number;
  airConditioning: boolean;
  doors: number;
  seats: number;
  luggageCapacity: number;
  transmission: Transmission;
  fuelType: FuelType;
  minimumDriverAge: number;
  dailyDistanceLimit: number;
  distance_extra_price?: number;
  quantity?: number;
  recommended?: boolean;
  notAvailable?: boolean;
  isCurrentVehicle?: boolean;
  security_deposits: Record<string, number>;
  category?: CarCategory | string | null;
};

export type LocalizedText = {
  en: string;
  fr: string;
  ru: string;
  de?: string;
  tr?: string;
  zh?: string;
  hi?: string;
  ja?: string;
  it?: string;
  pl?: string;
};

export type Step =
  | 'date-selection'
  | 'select-vehicle'
  | 'extras'
  | 'finalize-kyc'
  | 'finalize-payment';


/** A single feature line of a rental package, localized. */
export type PackageFeatureItem = {
  id: string;
  name: string;
  description: LocalizedText;
};

/** A rental package (standard / plus / premium) from our DB. */
export type RentalPackage = {
  id: string;
  packageKey: string;
  packageId: number; // ID of the matching additional charge in the HQ system
  features: PackageFeatureItem[];
};

export type ChargePrice = {
  withTaxes: { currency: string; amount: string };
  withoutTaxes: { currency: string; amount: string };
};

/** An additional charge (plan or addon) returned by /api/extras. */
export type ExtrasCharge = {
  id: number;
  label: string;
  /** Mandatory charges are always selected and can't be removed. */
  mandatory: boolean;
  selected: boolean;
  chargeType: string;
  /** HQ selection mode; "only_one" hides the quantity stepper. */
  selectionType: string;
  /** Quantity ceiling from HQ dropdown_options; null = no explicit limit. */
  maxQuantity: number | null;
  imageUrl: string | null;
  basePrice: ChargePrice;
  totalPrice: ChargePrice;
};

/** Pricing snapshot of the currently selected plan, used by the summary card. */
export type SelectedPlanPricing = {
  packageKey: string | null;
  totalPrice: ChargePrice;
  basePrice: ChargePrice;
};

/** A tax line returned by /api/extras (taxesDetails). */
export type TaxDetail = {
  name: string;
  /** For chargeType "percent" this is the rate (e.g. "18.0000000"). */
  basePrice: string;
  chargeType: string;
  totalAmount: { currency: string; amount: string };
};

/** A computed tax row for the summary card. */
export type SummaryTaxRow = {
  name: string;
  currency: string;
  amount: number;
};

/** A selected addon row for the summary card. */
export type SummaryExtraRow = {
  id: number;
  label: string;
  quantity: number;
  currency: string;
  /** Total for the quantity, excl. taxes. */
  amount: number;
};

import type { Vehicle } from "../Reservation/types";

export type {
  ExtrasCharge,
  Filters,
  RentalPackage,
  SelectedPlanPricing,
  SummaryExtraRow,
  SummaryTaxRow,
  TaxDetail,
} from "../Reservation/types";

export type { Vehicle };

/**
 * A vehicle enriched with its OTA availability status for the chosen
 * dates. Unavailable vehicles are listed with their pricing but can't
 * be selected.
 */
export type UpdateVehicle = Vehicle & {
  available: boolean;
};

/** The modification flow ends at the extras step — no review/payment. */
export type UpdateStep = "date-selection" | "select-vehicle" | "extras";

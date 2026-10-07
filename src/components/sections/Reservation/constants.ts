import type { CarCategory } from "./types";

export const CAR_CATEGORY_SIPP_CODES: Record<
  CarCategory,
  string[]
> = {
  city_cars: ["ECAV", "MDAV", "CDAH"],
  station_wagon: ["CWAV"],
  suv: ["CGAV", "IFAV", "IGAV", "IJAV"],
  premium: ["FFBD"],
  vans: ["FVAD", "SVAV"],
  minivans: ["EMAV"],
};

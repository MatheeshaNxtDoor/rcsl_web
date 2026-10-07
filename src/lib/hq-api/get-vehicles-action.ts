"use server";

import type { Vehicle } from "@/components/sections/Reservation/types";
import {
  getAvailableVehicles,
  type VehicleSearchInput,
} from "./vehicle-fetcher";

/*
 * Server Action: safe to call from client components.
 * Runs entirely on the server, so RESERVATION_API_KEY never
 * reaches the browser bundle.
 */
export async function getVehiclesAction(
  input: VehicleSearchInput,
): Promise<Vehicle[]> {
  return getAvailableVehicles(input);
}

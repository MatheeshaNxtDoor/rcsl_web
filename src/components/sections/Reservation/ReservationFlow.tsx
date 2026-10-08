'use client';

import {useRouter, useSearchParams} from 'next/navigation'
import {useState, useEffect, useMemo} from 'react'

import FiltersCard from "./FiltersCard"
import VehiclesCategory from './VehiclesCategory';
import VehiclesList from './VehiclesList'

type Step = 
    | 'date-selection'
    | 'select-vehicle'
    | 'extras'
    | 'finalize'



import type {
        Filters,
        Vehicle,
        Transmission,
        FuelType,
        CarCategory,
      } from "./types";
      
      import { CAR_CATEGORY_SIPP_CODES } from "./constants";
import { useTranslations } from 'next-intl';


const initialFilters: Filters = {
    transmission: [],
    fuelType: [],
    luggage: null,
    carCategory: [],
    minPricePerDay: null,
    maxPricePerDay: null,
    minSeats: null,
    maxSeats: null,
    distanceLimit: "all",
    minDistanceLimit: null,
    maxDistanceLimit: null,
    airConditioning: false,

  };
  

export default function ReservationFlow() {

    const t = useTranslations('')

    const router = useRouter()
    const searchParams = useSearchParams();


    const [step, setStep] = useState<Step>('select-vehicle');

    const [pickUpLocation, setPickUpLocation] = useState(
        () => searchParams.get("pick_up_location") ?? ""
    )
    const [dropOffLocation, setDropOffLocation] = useState(
        () => searchParams.get("drop_off_location") ?? ""
    )
    const [pickUpDate, setPickUpDate] = useState(
        () => searchParams.get("pick_up_date") ?? ""
    )
    const [dropOffDate, setDropOffDate] = useState(
        () => searchParams.get("drop_off_date") ?? ""
    )
    const [pickUpTime, setPickUpTime] = useState(
        () => searchParams.get("pick_up_time") ?? ""
    )
    const [dropOffTime, setDropOffTime] = useState(
        () => searchParams.get("drop_off_time") ?? ""
    )

    const [driverAge, setDriverAge] = useState(
      () => searchParams.get("driver_age") ?? ""
    )

    const sameReturnLocation =
      searchParams.get("same_return_location") === "true";
    const effectiveDropOffLocation = sameReturnLocation
      ? pickUpLocation
      : dropOffLocation;

    const [selectedVehicle, setSelectedVehicle] =
      useState<Vehicle | null>(null);


    const [filters, setFilters] =
     useState<Filters>(initialFilters);

    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        async function fetchVehicles() {
          try {
            setLoading(true);
            setError("");
      
            const response = await fetch("/api/vehicles", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                pick_up_date: pickUpDate,
                drop_off_date: dropOffDate,
                pick_up_time: toHoursAndMinutes(pickUpTime),
                drop_off_time: toHoursAndMinutes(dropOffTime),
                pick_up_location: pickUpLocation,
                drop_off_location: effectiveDropOffLocation,
              }),
            });

      
            const data = await response.json();
      
            if (!response.ok) {
                console.error("Vehicles API failed:", {
                  status: response.status,
                  statusText: response.statusText,
                  response: data,
                });
              
                throw new Error(
                  data.error ||
                    data.message ||
                    `Vehicles API returned ${response.status}`,
                );
              }
      
            setVehicles(data.vehicles ?? []);
             } catch (error) {
            console.error(error);
            setError("Could not load vehicles");
          } finally {
            setLoading(false);
          }
        }
      
        if (
          pickUpLocation &&
          effectiveDropOffLocation &&
          pickUpDate &&
          dropOffDate &&
          pickUpTime &&
          dropOffTime
        ) {
          fetchVehicles();
        }
      }, [
        pickUpLocation,
        effectiveDropOffLocation,
        pickUpDate,
        dropOffDate,
        pickUpTime,
        dropOffTime,
      ]);

    useEffect(() => {

    })

      const filteredVehicles = useMemo(() => {
        return vehicles.filter((vehicle) => {
          const matchesTransmission =
            filters.transmission.length === 0 ||
            filters.transmission.includes(vehicle.transmission);
      
          const matchesFuelType =
            filters.fuelType.length === 0 ||
            filters.fuelType.includes(vehicle.fuelType);
      
          const matchesCarCategory =
            filters.carCategory.length === 0 ||
            filters.carCategory.some((category) =>
              CAR_CATEGORY_SIPP_CODES[category].includes(
                vehicle.sippCode
              )
            );
      
          const matchesAirConditioning =
            !filters.airConditioning ||
            vehicle.airConditioning;
      
          const matchesLuggage =
            filters.luggage === null ||
            vehicle.luggageCapacity >= filters.luggage;
      
          const matchesMinPrice =
            filters.minPricePerDay === null ||
            vehicle.baseDailyPrice >= filters.minPricePerDay;
      
          const matchesMaxPrice =
            filters.maxPricePerDay === null ||
            vehicle.baseDailyPrice <= filters.maxPricePerDay;
      
          const matchesMinSeats =
            filters.minSeats === null ||
            vehicle.seats >= filters.minSeats;
      
          const matchesMaxSeats =
            filters.maxSeats === null ||
            vehicle.seats <= filters.maxSeats;
      
          const distanceFilterActive =
            filters.distanceLimit === "per_day" ||
            filters.distanceLimit === "per_week" ||
            filters.distanceLimit === "per_month";

          const distancePeriodMultiplier =
            filters.distanceLimit === "per_week"
              ? 7
              : filters.distanceLimit === "per_month"
                ? 30
                : 1;

          const vehicleDistanceLimit =
            vehicle.dailyDistanceLimit * distancePeriodMultiplier;

          const matchesMinDistance =
            !distanceFilterActive ||
            filters.minDistanceLimit === null ||
            vehicleDistanceLimit >= filters.minDistanceLimit;

          const matchesMaxDistance =
            !distanceFilterActive ||
            filters.maxDistanceLimit === null ||
            vehicleDistanceLimit <= filters.maxDistanceLimit;
      
          return (
            matchesTransmission &&
            matchesFuelType &&
            matchesCarCategory &&
            matchesAirConditioning &&
            matchesLuggage &&
            matchesMinPrice &&
            matchesMaxPrice &&
            matchesMinSeats &&
            matchesMaxSeats &&
            matchesMinDistance &&
            matchesMaxDistance
          );
        });
      }, [vehicles, filters]);
      




      function toHoursAndMinutes(time: string) {
        return time.split(":").slice(0, 2).join(":");
      }
      
    
      function toggleFilter(
        key: "transmission" | "fuelType" | "carCategory",
        value: string
      ) {
        setFilters((currentFilters) => {
          const selectedValues = currentFilters[key] as string[];
      
          const alreadySelected = selectedValues.includes(value);
      
          return {
            ...currentFilters,
            [key]: alreadySelected
              ? selectedValues.filter((item) => item !== value)
              : [...selectedValues, value],
          };
        });
      }
      
      
      
      function updateFilter<K extends keyof Filters>(
        key: K,
        value: Filters[K]
      ) {
        setFilters((currentFilters) => ({
          ...currentFilters,
          [key]: value,
        }));
      }
      
    
      function resetFilters() {
        setFilters(initialFilters);
      }

      function handleSelectVehicle(vehicle: Vehicle) {
        setSelectedVehicle(vehicle);
        setStep("extras"); // your next step
      }
      
      
      
      return (
        <div className="section relative">
            <div className="content-wrapper relative z-10 flex flex-col items-center justify-center">
            {step == 'select-vehicle' && (
            <>
              <div></div>
                <div className="grid grid-cols-4 relative gap-[0.625rem] w-full">
                    <div className="relative col-span-1">
                        <FiltersCard
                            filters={filters}
                            onToggleFilter={toggleFilter}
                            onUpdateFilter={updateFilter}
                            onReset={resetFilters}
                        />
                    </div>

                    <div className="relative col-span-3 w-full px-[1.5625rem]">
                        <VehiclesCategory
                          filters={filters}
                          onToggleFilter={toggleFilter}
                          onUpdateFilter={updateFilter}
                          onReset={resetFilters}
                          />
                        <VehiclesList
                        vehicles={filteredVehicles}
                        loading={loading}
                        error={error}
                        onSelectVehicle={handleSelectVehicle}
                        driverAge={Number(driverAge)}
                        />
                    </div>

                </div>
                </>
                )}

                {step == 'extras' && (
                  <>
                    <div className='grid grid-cols-6 relative gap-[1.5625rem] w-full min-h-[100px]'>
                      <div className='col-span-4 w-full flex flex-col gap-[1.5625rem]'>


                        <div className="w-full flex flex-col gap-[0.625rem]">
                          <h3>{t('reservation_page.plans_and_extras.title')}</h3>
                          <p>{t('reservation_page.plans_and_extras.description')}</p>
                        </div>

                        <div className="w-full flex flex-col gap-[0.625rem]">
                          <h5>{t('reservation_page.plans_and_extras.plans')}</h5>

                          <div className="grid grid-cols-3 relative w-full min-h-[100px] gap-[1.5625rem]">

                            <div className="w-full border border-[#D9D9D9] rounded-[0.625rem] p-[1.25rem] flex flex-col gap-[0.625rem]">
                              <p className="!text-[1.125rem] !font-semibold">Standard</p>
                              <ul className="flex flex-col gap-[0.3125rem] list-disc pl-4 text-[#666]">
                                <li>Collision Damage Waiver (CDW)</li>
                                <li>Standard Deposit</li>
                                <li>Full Excess</li>
                                <li>Airport delivery and collection</li>
                              </ul>
                            </div>

                            <div className="w-full border border-[#D9D9D9] rounded-[0.625rem] p-[1.25rem] flex flex-col gap-[0.625rem]">
                              <p className="!text-[1.125rem] !font-semibold">Plus</p>
                              <p className="text-[#666]">Everything in Standard, plus:</p>
                              <ul className="flex flex-col gap-[0.3125rem] list-disc pl-4 text-[#666]">
                                <li>Glass, lights and tyre protection</li>
                                <li>Reduced Excess</li>
                                <li>Reduced deposit</li>
                              </ul>
                            </div>

                            <div className="w-full border border-[#D9D9D9] rounded-[0.625rem] p-[1.25rem] flex flex-col gap-[0.625rem]">
                              <p className="!text-[1.125rem] !font-semibold">Premium</p>
                              <p className="text-[#666]">Everything in Plus, plus:</p>
                              <ul className="flex flex-col gap-[0.3125rem] list-disc pl-4 text-[#666]">
                                <li>Zero excess</li>
                                <li>Lowest deposit</li>
                                <li>Temporary Sri Lankan Driving Permit included.</li>
                              </ul>
                            </div>

                          </div>

                        </div>

                      </div>
                    </div>

                  </>
                )}
            </div>
        </div>
      )
      

}
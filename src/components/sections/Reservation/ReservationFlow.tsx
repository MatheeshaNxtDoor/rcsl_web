'use client';

import {useRouter, useSearchParams} from 'next/navigation'
import {useState} from 'react'

type Step = 
    | 'date-selection'
    | 'select-vehicle'
    | 'extras'
    | 'finalize'

type Vehicle = {
    id: number;
    name: string;
    imageUrl: string;
    baseDailyPrice: number;
    totalPrice: number;
    airConditioning: boolean;
    doors: number;
    seats: number;
    luggageCapacity: number;
    transmission: 'manual' | 'automatic';
    fuelType: 'petrol' | 'diesel' | 'electric';
    minimumDriverAge: number;

    dailyDistanceLimit: number;

    security_deposits: Record<string, number>;
}


export default function ReservationFlow() {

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
}
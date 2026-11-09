export type ApiMoney = {
    currency?: string;
    currency_icon?: string;
    amount?: string;
    usd_amount?: string;
    amount_for_display?: string;
};

export type ApiAdditionalCharge = {
    id: number;
    name: string | null;
    categoryId: number | null;
    category: string | null;
    quantity: number;
    chargeType: string | null; // "daily" | "amount" | ...
    mandatory: boolean;
    selected: boolean;
    shortDescription: string | null;
    unitPrice: string | null; // per unit, without taxes (raw decimal string)
    totalPrice: ApiMoney | null; // quantity x unit, without taxes
};

export type ApiTax = {
    name: string | null;
    basePrice: string | null; // e.g. "18.0000000" — the rate
    chargeType: string | null; // "percent"
    totalAmount: ApiMoney | null;
};

export type ApiBookingResponse = {
    id: string;
    bookingNumber: string | null;
    platform: string;
    status: string;
    checkInStatus: string | null;
    vehicleName: string;
    vehicleImage: string;
    vehicleDescription: string | null;
    seats?: number | null;
    bags?: number | null;
    luggageCapacity?: number | null;
    doors?: number | null;
    airConditioning?: boolean | null;
    transmission?: string | null;
    engineType?: string | null;
    pickUpLocation: string | null;
    returnLocation: string | null;
    pickUpDate: string;
    pickUpTime: string;
    returnDate: string;
    returnTime: string;
    currency: string;
    publicLink: string | null;
    totalDays: number | null;
    vehiclePrice: ApiMoney | null;
    vehicleDailyPrice: ApiMoney | null;
    taxesAmount: string | null;
    totalAmount: ApiMoney | null;
    outstandingBalance: ApiMoney | null;
    totalPaid: ApiMoney | null;
    additionalCharges: ApiAdditionalCharge[];
    applicableTaxes: ApiTax[];
};

export type ApiUnauthBookingResponse = {
    id: string;
    bookingNumber: string | null;
    status: string;
    platform: string;
    vehicleName: string | null;
    vehicleImage: string | null;
    seats?: number | null;
    bags?: number | null;
    luggageCapacity?: number | null;
    doors?: number | null;
    airConditioning?: boolean | null;
    transmission?: string | null;
    engineType?: string | null;
    pickUpDate: string;
    pickUpTime: string;
}

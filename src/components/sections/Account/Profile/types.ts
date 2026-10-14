export type Profile = {
    firstName: string;
    lastName: string;
    phone: string;
    dateOfBirth: string;
    email: string;
    hq_id: string | null;
  };
  
  export type BillingAddress = {
    id: string;
    country: string;
    address: string;
    addressSecondary?: string;
    city: string;
    state: string;
    zip: string;
    companyName?: string;
  };
  
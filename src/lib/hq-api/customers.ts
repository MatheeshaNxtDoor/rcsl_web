/**
 * HQ customer (contact) helpers: email lookup + registration.
 * Server-side only — uses the HQ Basic auth credentials.
 */

const HQ_URL = process.env.RESERVATION_API_URL!;
const HQ_KEY = process.env.RESERVATION_API_KEY!;

// a

const HQ_HEADERS = {
  Authorization: `Basic ${HQ_KEY}`,
};

export type HqCustomerLookupResult = {
  exists: boolean;
  hqCustomerId: number | null;
};

/**
 * Finds an HQ contact (category 3) by email using HQ's `filters` query param
 * (JSON array: [{type, column, operator, value}]). `contains` is a substring
 * match, so the result is verified as an exact, case-insensitive match.
 */
export async function lookupHqCustomerByEmail(
  email: string
): Promise<HqCustomerLookupResult> {
  const target = email.trim().toLowerCase();

  if (!target) return { exists: false, hqCustomerId: null };

  const filters = JSON.stringify([
    { type: 'string', column: 'email', operator: 'contains', value: target },
  ]);

  const response = await fetch(
    `${HQ_URL}/contacts/categories/3/contacts?filters=${encodeURIComponent(filters)}`,
    { headers: HQ_HEADERS }
  );

  if (!response.ok) {
    throw new Error(`HQ contacts lookup failed with ${response.status}`);
  }

  const data = await response.json();
  const contacts: { id: number; email?: string | null }[] = data.data ?? [];

  const match = contacts.find(
    (contact) => (contact.email ?? '').trim().toLowerCase() === target
  );

  return match
    ? { exists: true, hqCustomerId: Number(match.id) }
    : { exists: false, hqCustomerId: null };
}

export type HqCustomerRegistrationInput = {
  pickUpDate: string;
  pickUpTime: string;
  dropOffDate: string;
  dropOffTime: string;
  pickUpLocation: string;
  dropOffLocation: string;
  vehicleClassId: number;

  firstName: string;
  lastName: string;
  email: string;
  street?: string | null;
  city?: string | null;
  zip?: string | null;
  country?: string | null;
  dateOfBirth: string;
  phone: string;
};

/**
 * Registers a customer on HQ (POST /car-rental/reservations/customer,
 * form-data) and returns the HQ customer id.
 */
export async function registerHqCustomer(
  input: HqCustomerRegistrationInput
): Promise<number> {
  const formData = new FormData();

  formData.append('pick_up_date', input.pickUpDate);
  formData.append('pick_up_time', input.pickUpTime);
  formData.append('return_date', input.dropOffDate);
  formData.append('return_time', input.dropOffTime);
  formData.append('pick_up_location', input.pickUpLocation);
  formData.append('return_location', input.dropOffLocation);
  formData.append('brand_id', '1');
  formData.append('vehicle_class_id', String(input.vehicleClassId));

  formData.append('contact_entity', 'person');
  formData.append('first_name', input.firstName);
  formData.append('last_name', input.lastName);
  formData.append('email', input.email);
  if (input.street) formData.append('street', input.street);
  if (input.city) formData.append('city', input.city);
  if (input.zip) formData.append('zip', input.zip);
  if (input.country) formData.append('country', input.country);
  formData.append('birthdate', input.dateOfBirth);
  formData.append('phone_number', input.phone);

  const response = await fetch(
    `${HQ_URL}/car-rental/reservations/customer`,
    {
      method: 'POST',
      headers: HQ_HEADERS,
      body: formData,
    }
  );

  const data = await response.json();

  if (!response.ok || data.success === false) {
    const message =
      data?.errors?.error_message ||
      data?.message ||
      `HQ customer registration failed with ${response.status}`;

    throw new Error(message);
  }

  const hqCustomerId = Number(data?.data?.customer?.id);

  if (!hqCustomerId) {
    throw new Error('HQ did not return a customer id');
  }

  return hqCustomerId;
}

/**
 * Updates an existing HQ customer contact's country.
 */
export async function updateHqCustomerCountry(
  hqCustomerId: number,
  country: string
): Promise<void> {
  try {
    const formData = new FormData();
    formData.append('country', country);

    await fetch(`${HQ_URL}/contacts/categories/3/contacts/${hqCustomerId}`, {
      method: 'PUT',
      headers: HQ_HEADERS,
      body: formData,
    });
  } catch (error) {
    console.error('Failed to update HQ customer country:', error);
  }
}

export type FleetLocation = {
  id: string;
  name: string;
  is_airport: boolean;
  country: string;
  city: string;
};

type FleetLocationsResponse = {
  fleets_locations: {
    id: number;
    name: string;
    is_airport?: boolean;
    country: string;
    city: string;
  }[];
};

export async function getReservationLocations(): Promise<FleetLocation[]> {
  const response = await fetch(
    `${process.env.RESERVATION_API_URL}/fleets/locations`,
    {
      headers: {
        Authorization: `Basic ${process.env.RESERVATION_API_KEY}`,
      },
      cache: 'no-store',
    },
  );

  if (!response.ok) {
    const errorBody = await response.text();

    console.debug('Failed to fetch fleet locations:', {
      status: response.status,
      statusText: response.statusText,
      body: errorBody,
    });
    throw new Error('Unable to ');
  }

  const data: FleetLocationsResponse = await response.json();

  return data.fleets_locations.map(({ id, name, is_airport, country, city }) => ({
    id: String(id),
    name,
    is_airport: Boolean(is_airport),
    country,
    city,
  }));
}

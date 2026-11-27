import * as Location from 'expo-location';

export type Coordinates = {
  latitude: number;
  longitude: number;
};

type GeoapifyFeature = {
  properties: {
    place_id?: string;
    osm_id?: number;
    name?: string;
    formatted?: string;
    address_line1?: string;
    address_line2?: string;
    categories?: string[];
  };
  geometry?: { coordinates?: [number, number] };
};

type GeoapifyCollection = {
  features?: GeoapifyFeature[];
};

const apiKey = process.env.EXPO_PUBLIC_GEOAPIFY_API_KEY;

const categorySearches: Record<string, string> = {
  Cafes: 'catering.cafe,catering.restaurant',
  Nature: 'leisure.park,natural.forest,natural.water',
  'Art & culture': 'entertainment.culture,tourism.attraction',
  Shopping: 'commercial.shopping_mall,commercial.marketplace',
  History: 'tourism.sights,heritage',
};

export function getLocationPermissionMessage() {
  return 'StepOut uses your location to center the map and find real places nearby. Your location is only used to make recommendations.';
}

export async function requestCurrentCoordinates(): Promise<{
  coordinates?: Coordinates;
  permission: Location.PermissionStatus;
}> {
  const current = await Location.getForegroundPermissionsAsync();
  let permission = current.status;

  if (permission !== Location.PermissionStatus.GRANTED) {
    const requested = await Location.requestForegroundPermissionsAsync();
    permission = requested.status;
  }

  if (permission !== Location.PermissionStatus.GRANTED) {
    return { permission };
  }

  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });
  return {
    permission,
    coordinates: {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
    },
  };
}

function requireApiKey() {
  if (!apiKey) {
    throw new Error(
      'Geoapify is not configured. Add EXPO_PUBLIC_GEOAPIFY_API_KEY to .env.',
    );
  }
  return apiKey;
}

async function handleApiResponse(response: Response) {
  if (response.status === 429) {
    throw new Error('The map service is rate limited right now. Please try again shortly.');
  }
  if (!response.ok) {
    throw new Error('The location service is temporarily unavailable.');
  }
}

export async function geocodeLocation(query: string) {
  const key = requireApiKey();
  const response = await fetch(
    `https://api.geoapify.com/v1/geocode/search?text=${encodeURIComponent(query)}&limit=1&apiKey=${key}`,
  );
  await handleApiResponse(response);
  const body = (await response.json()) as GeoapifyCollection;
  const result = body.features?.[0];
  const coordinates = result?.geometry?.coordinates;
  if (!coordinates) {
    throw new Error('We could not find that location. Try a more specific address.');
  }
  return {
    address: result.properties.formatted || result.properties.address_line1 || query,
    coordinates: {
      latitude: coordinates[1],
      longitude: coordinates[0],
    },
  };
}

export async function reverseGeocode(coordinates: Coordinates) {
  const key = requireApiKey();
  const response = await fetch(
    `https://api.geoapify.com/v1/geocode/reverse?lat=${coordinates.latitude}&lon=${coordinates.longitude}&limit=1&apiKey=${key}`,
  );
  await handleApiResponse(response);
  const body = (await response.json()) as GeoapifyCollection;
  return body.features?.[0]?.properties.formatted;
}

export async function findNearbyPlaces(
  coordinates: Coordinates,
  categories: string[],
  excludedIds: string[] = [],
) {
  const key = requireApiKey();
  if (!categories.length) return [];

  const responses = await Promise.all(
    categories.map(async (category) => {
      const categoryQuery = categorySearches[category];
      if (!categoryQuery) return [];
      const response = await fetch(
        `https://api.geoapify.com/v2/places?categories=${encodeURIComponent(categoryQuery)}&filter=circle:${coordinates.longitude},${coordinates.latitude},10000&bias=proximity:${coordinates.longitude},${coordinates.latitude}&limit=50&apiKey=${key}`,
      );
      await handleApiResponse(response);
      const body = (await response.json()) as GeoapifyCollection;
      return (body.features || []).map((feature) => ({ feature, category }));
    }),
  );

  const seen = new Set<string>();
  return responses
    .flat()
    .filter(({ feature }) => {
      const properties = feature.properties;
      const longitude = feature.geometry?.coordinates?.[0];
      const latitude = feature.geometry?.coordinates?.[1];
      const id = `geoapify:${properties.place_id || properties.osm_id || properties.formatted || properties.name}`;
      if (
        typeof longitude !== 'number' ||
        typeof latitude !== 'number' ||
        !Number.isFinite(longitude) ||
        !Number.isFinite(latitude) ||
        seen.has(id) ||
        excludedIds.includes(id)
      ) return false;
      const distance = distanceInKilometers(coordinates, { latitude, longitude });
      if (distance > 10) return false;
      seen.add(id);
      return true;
    })
    .map(({ feature, category }) => {
      const [longitude, latitude] = feature.geometry!.coordinates!;
      const placeCoordinates = { latitude, longitude };
      const id = `geoapify:${feature.properties.place_id || feature.properties.osm_id || feature.properties.formatted || feature.properties.name}`;
      const distance = distanceInKilometers(coordinates, placeCoordinates);
      return {
        id,
        name: feature.properties.name || feature.properties.address_line1 || 'Nearby place',
        category: category as 'Cafes' | 'Nature' | 'Art & culture' | 'Shopping' | 'History',
        description: feature.properties.formatted || feature.properties.address_line2 || 'A nearby place worth discovering.',
        distance: formatDistance(distance),
        distanceKm: distance,
        address: feature.properties.formatted || feature.properties.address_line2 || 'Address unavailable',
        coordinate: placeCoordinates,
        accent: accentForCategory(category),
      };
    })
    .sort((a, b) => parseDistance(a.distance) - parseDistance(b.distance))
    .slice(0, 50);
}

export function distanceInKilometers(from: Coordinates, to: Coordinates) {
  const earthRadius = 6371;
  const latitudeDelta = ((to.latitude - from.latitude) * Math.PI) / 180;
  const longitudeDelta = ((to.longitude - from.longitude) * Math.PI) / 180;
  const latitude = (from.latitude * Math.PI) / 180;
  const targetLatitude = (to.latitude * Math.PI) / 180;
  const value =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(latitude) * Math.cos(targetLatitude) * Math.sin(longitudeDelta / 2) ** 2;
  return earthRadius * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}

function formatDistance(distance: number) {
  return distance < 1 ? `${Math.round(distance * 1000)} m` : `${distance.toFixed(1)} km`;
}

function parseDistance(distance: string) {
  return distance.endsWith('km') ? Number.parseFloat(distance) * 1000 : Number.parseFloat(distance);
}

function accentForCategory(category: string) {
  return {
    Cafes: '#F2B263',
    Nature: '#94C7A1',
    'Art & culture': '#C6A6D8',
    Shopping: '#E594B1',
    History: '#C6B179',
  }[category] || '#D7A45D';
}

export interface Coordinates {
  latitude: number;
  longitude: number;
}

const GEOCODE_CACHE = new Map<string, Coordinates>();
const REVERSE_CACHE = new Map<string, string>();

const NOMINATIM_HEADERS = {
  'User-Agent': 'WonderWash/1.0 (owner-app)',
};

function cacheKey(lat: number, lng: number): string {
  return `${lat.toFixed(5)},${lng.toFixed(5)}`;
}

export async function geocodeAddress(address: string): Promise<Coordinates | null> {
  const query = address.trim();
  if (!query) return null;

  const key = query.toLowerCase();
  const cached = GEOCODE_CACHE.get(key);
  if (cached) return cached;

  try {
    const url =
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`;
    const response = await fetch(url, { headers: NOMINATIM_HEADERS });
    if (!response.ok) return null;

    const results = (await response.json()) as Array<{ lat: string; lon: string }>;
    const hit = results[0];
    if (!hit) return null;

    const coords = {
      latitude: Number.parseFloat(hit.lat),
      longitude: Number.parseFloat(hit.lon),
    };
    GEOCODE_CACHE.set(key, coords);
    return coords;
  } catch {
    return null;
  }
}

export async function reverseGeocode(
  latitude: number,
  longitude: number,
): Promise<string | null> {
  const key = cacheKey(latitude, longitude);
  const cached = REVERSE_CACHE.get(key);
  if (cached) return cached;

  try {
    const url =
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`;
    const response = await fetch(url, { headers: NOMINATIM_HEADERS });
    if (!response.ok) return null;

    const result = (await response.json()) as { display_name?: string };
    const address = result.display_name?.trim() ?? null;
    if (address) REVERSE_CACHE.set(key, address);
    return address;
  } catch {
    return null;
  }
}

export const STAFFORD_REGION: Coordinates & {
  latitudeDelta: number;
  longitudeDelta: number;
} = {
  latitude: 38.4221,
  longitude: -77.4083,
  latitudeDelta: 0.12,
  longitudeDelta: 0.12,
};

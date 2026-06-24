import { Linking, Platform } from 'react-native';
import type { RouteStop } from '@powerwash/shared';
import type { Coordinates } from '@/lib/geocoding';

const EARTH_RADIUS_MILES = 3958.8;
const MAX_GOOGLE_WAYPOINTS = 9;

export function haversineMiles(a: Coordinates, b: Coordinates): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;

  return 2 * EARTH_RADIUS_MILES * Math.asin(Math.sqrt(h));
}

export function orderByNearestNeighbor(
  stops: RouteStop[],
  start: Coordinates,
): RouteStop[] {
  if (stops.length <= 1) return [...stops];

  const remaining = [...stops];
  const ordered: RouteStop[] = [];
  let current = start;

  while (remaining.length > 0) {
    let nearestIndex = 0;
    let nearestDistance = Number.POSITIVE_INFINITY;

    for (let i = 0; i < remaining.length; i++) {
      const stop = remaining[i];
      const distance = haversineMiles(current, {
        latitude: stop.latitude,
        longitude: stop.longitude,
      });
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestIndex = i;
      }
    }

    const [next] = remaining.splice(nearestIndex, 1);
    ordered.push(next);
    current = { latitude: next.latitude, longitude: next.longitude };
  }

  return ordered;
}

export function estimateRouteMiles(stops: RouteStop[], origin?: Coordinates): number {
  if (stops.length === 0) return 0;

  let total = 0;
  let current: Coordinates = origin ?? {
    latitude: stops[0].latitude,
    longitude: stops[0].longitude,
  };

  for (const stop of stops) {
    total += haversineMiles(current, {
      latitude: stop.latitude,
      longitude: stop.longitude,
    });
    current = { latitude: stop.latitude, longitude: stop.longitude };
  }

  return total;
}

export function openStopNavigation(stop: RouteStop): void {
  const query = encodeURIComponent(stop.address);
  const coordQuery = `${stop.latitude},${stop.longitude}`;

  const url = Platform.select({
    ios: `maps:0,0?q=${query}&ll=${coordQuery}`,
    android: `google.navigation:q=${coordQuery}`,
    default: `https://www.google.com/maps/dir/?api=1&destination=${coordQuery}`,
  });

  if (url) Linking.openURL(url);
}

export function buildGoogleMapsRouteUrl(
  stops: RouteStop[],
  origin?: Coordinates,
): string | null {
  if (stops.length === 0) return null;

  if (stops.length === 1) {
    const stop = stops[0];
    const params = new URLSearchParams({
      api: '1',
      destination: `${stop.latitude},${stop.longitude}`,
    });
    if (origin) {
      params.set('origin', `${origin.latitude},${origin.longitude}`);
    }
    return `https://www.google.com/maps/dir/?${params.toString()}`;
  }

  const destination = stops[stops.length - 1];
  const middle = stops.slice(0, -1);
  const limitedMiddle = middle.slice(0, MAX_GOOGLE_WAYPOINTS);

  const params = new URLSearchParams({
    api: '1',
    destination: `${destination.latitude},${destination.longitude}`,
  });

  if (origin) {
    params.set('origin', `${origin.latitude},${origin.longitude}`);
  } else {
    params.set('origin', `${middle[0].latitude},${middle[0].longitude}`);
  }

  const waypointSlice = origin ? limitedMiddle : limitedMiddle.slice(1);
  if (waypointSlice.length > 0) {
    params.set(
      'waypoints',
      waypointSlice.map((stop) => `${stop.latitude},${stop.longitude}`).join('|'),
    );
  }

  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function openFullRoute(stops: RouteStop[], origin?: Coordinates): void {
  const url = buildGoogleMapsRouteUrl(stops, origin);
  if (url) Linking.openURL(url);
}

export function formatRouteDistance(miles: number): string {
  if (miles < 0.1) return 'Less than 0.1 mi';
  if (miles < 10) return `${miles.toFixed(1)} mi`;
  return `${Math.round(miles)} mi`;
}

import type { Client, Job, Quote } from '@powerwash/shared';
import { geocodeAddress, type Coordinates } from '@/lib/geocoding';
import { supabase } from '@/lib/supabase';

export async function resolveCoordinates(
  table: 'clients' | 'quotes' | 'jobs',
  id: string,
  address: string,
  latitude: number | null,
  longitude: number | null,
): Promise<Coordinates | null> {
  if (latitude != null && longitude != null) {
    return { latitude, longitude };
  }

  const coords = await geocodeAddress(address);
  if (!coords) return null;

  await supabase
    .from(table)
    .update({ latitude: coords.latitude, longitude: coords.longitude })
    .eq('id', id);

  return coords;
}

export function isToday(dateString: string): boolean {
  const date = new Date(dateString);
  const now = new Date();
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  );
}

export type { Client, Job, Quote };

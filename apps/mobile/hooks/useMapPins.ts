import { useCallback, useState } from 'react';
import type { Client, Job, MapPin, Quote } from '@powerwash/shared';
import { resolveCoordinates } from '@/lib/mapCoordinates';
import type { Coordinates } from '@/lib/geocoding';
import { supabase } from '@/lib/supabase';

function quoteToPin(quote: Quote, coords: Coordinates): MapPin {
  return {
    id: `quote-${quote.id}`,
    type: 'quote',
    latitude: coords.latitude,
    longitude: coords.longitude,
    title: quote.name,
    subtitle: 'Web lead',
    address: quote.address,
    status: quote.status,
    notes: quote.notes,
    quoteId: quote.id,
  };
}

function clientToPin(client: Client, coords: Coordinates): MapPin {
  return {
    id: `client-${client.id}`,
    type: 'client',
    latitude: coords.latitude,
    longitude: coords.longitude,
    title: client.name,
    subtitle: client.phone,
    address: client.address,
    status: client.status,
    notes: client.notes,
    clientId: client.id,
    quoteId: client.quote_id ?? undefined,
  };
}

function jobToPin(job: Job, clientName: string, coords: Coordinates): MapPin {
  return {
    id: `job-${job.id}`,
    type: 'job',
    latitude: coords.latitude,
    longitude: coords.longitude,
    title: clientName,
    subtitle: new Date(job.scheduled_at).toLocaleString(),
    address: job.address,
    status: job.status,
    notes: job.notes,
    clientId: job.client_id,
    jobId: job.id,
  };
}

export function useMapPins() {
  const [pins, setPins] = useState<MapPin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);

    const [quotesRes, clientsRes, jobsRes] = await Promise.all([
      supabase
        .from('quotes')
        .select('*')
        .in('status', ['pending', 'contacted'])
        .order('created_at', { ascending: false }),
      supabase.from('clients').select('*').order('created_at', { ascending: false }),
      supabase
        .from('jobs')
        .select('*')
        .in('status', ['scheduled', 'in_progress'])
        .order('scheduled_at', { ascending: true }),
    ]);

    if (quotesRes.error || clientsRes.error || jobsRes.error) {
      setError(
        quotesRes.error?.message ??
          clientsRes.error?.message ??
          jobsRes.error?.message ??
          'Failed to load map data',
      );
      setLoading(false);
      return;
    }

    const quotes = (quotesRes.data ?? []) as Quote[];
    const clients = (clientsRes.data ?? []) as Client[];
    const jobs = (jobsRes.data ?? []) as Job[];
    const clientById = new Map(clients.map((client) => [client.id, client]));

    const nextPins: MapPin[] = [];

    for (const quote of quotes) {
      if (quote.client_id) continue;
      const coords = await resolveCoordinates(
        'quotes',
        quote.id,
        quote.address,
        quote.latitude,
        quote.longitude,
      );
      if (coords) nextPins.push(quoteToPin(quote, coords));
    }

    for (const client of clients) {
      const coords = await resolveCoordinates(
        'clients',
        client.id,
        client.address,
        client.latitude,
        client.longitude,
      );
      if (coords) nextPins.push(clientToPin(client, coords));
    }

    for (const job of jobs) {
      const client = clientById.get(job.client_id);
      const coords = await resolveCoordinates(
        'jobs',
        job.id,
        job.address,
        job.latitude ?? client?.latitude ?? null,
        job.longitude ?? client?.longitude ?? null,
      );
      if (coords) {
        nextPins.push(jobToPin(job, client?.name ?? 'Scheduled job', coords));
      }
    }

    setPins(nextPins);
    setLoading(false);
  }, []);

  return { pins, loading, error, refresh };
}

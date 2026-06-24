import { useCallback, useState } from 'react';
import type { Client, Job, Quote, RouteMode, RouteStop } from '@powerwash/shared';
import { isToday, resolveCoordinates } from '@/lib/mapCoordinates';
import { supabase } from '@/lib/supabase';
import { formatDateTime } from '@/lib/utils';

function formatTime(dateString: string): string {
  return new Date(dateString).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function useRouteStops(mode: RouteMode) {
  const [stops, setStops] = useState<RouteStop[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);

    if (mode === 'jobs') {
      const { data, error: jobsError } = await supabase
        .from('jobs')
        .select('*, clients(*)')
        .in('status', ['scheduled', 'in_progress'])
        .order('scheduled_at', { ascending: true });

      if (jobsError) {
        setError(jobsError.message);
        setLoading(false);
        return;
      }

      const jobs = (data ?? []) as Array<Job & { clients: Client | null }>;
      const todaysJobs = jobs.filter((job) => isToday(job.scheduled_at));
      const nextStops: RouteStop[] = [];

      for (const job of todaysJobs) {
        const coords = await resolveCoordinates(
          'jobs',
          job.id,
          job.address,
          job.latitude ?? job.clients?.latitude ?? null,
          job.longitude ?? job.clients?.longitude ?? null,
        );
        if (!coords) continue;

        nextStops.push({
          id: `job-${job.id}`,
          title: job.clients?.name ?? 'Scheduled job',
          subtitle: formatTime(job.scheduled_at),
          address: job.address,
          latitude: coords.latitude,
          longitude: coords.longitude,
          type: 'job',
          jobId: job.id,
          clientId: job.client_id,
          scheduledAt: job.scheduled_at,
        });
      }

      setStops(nextStops);
      setLoading(false);
      return;
    }

    const [quotesRes, clientsRes] = await Promise.all([
      supabase
        .from('quotes')
        .select('*')
        .in('status', ['pending', 'contacted'])
        .is('client_id', null)
        .order('created_at', { ascending: false }),
      supabase
        .from('clients')
        .select('*')
        .eq('status', 'lead')
        .order('created_at', { ascending: false }),
    ]);

    if (quotesRes.error || clientsRes.error) {
      setError(quotesRes.error?.message ?? clientsRes.error?.message ?? 'Failed to load leads');
      setLoading(false);
      return;
    }

    const quotes = (quotesRes.data ?? []) as Quote[];
    const clients = (clientsRes.data ?? []) as Client[];
    const nextStops: RouteStop[] = [];

    for (const quote of quotes) {
      const coords = await resolveCoordinates(
        'quotes',
        quote.id,
        quote.address,
        quote.latitude,
        quote.longitude,
      );
      if (!coords) continue;

      nextStops.push({
        id: `quote-${quote.id}`,
        title: quote.name,
        subtitle: quote.status === 'pending' ? 'Web lead' : 'Contacted',
        address: quote.address,
        latitude: coords.latitude,
        longitude: coords.longitude,
        type: 'lead',
        quoteId: quote.id,
      });
    }

    for (const client of clients) {
      const coords = await resolveCoordinates(
        'clients',
        client.id,
        client.address,
        client.latitude,
        client.longitude,
      );
      if (!coords) continue;

      nextStops.push({
        id: `client-${client.id}`,
        title: client.name,
        subtitle: client.phone,
        address: client.address,
        latitude: coords.latitude,
        longitude: coords.longitude,
        type: 'lead',
        clientId: client.id,
      });
    }

    setStops(nextStops);
    setLoading(false);
  }, [mode]);

  return { stops, loading, error, refresh };
}

export function getRouteTitle(mode: RouteMode): string {
  return mode === 'jobs' ? "Today's Job Route" : 'Lead Knocking Route';
}

export function getRouteSubtitle(mode: RouteMode, count: number): string {
  if (count === 0) {
    return mode === 'jobs'
      ? 'No jobs scheduled for today — enjoy the break!'
      : 'No open leads nearby. Long-press the map to drop a new pin.';
  }
  if (mode === 'jobs') {
    return `${count} stop${count === 1 ? '' : 's'} on your schedule today`;
  }
  return `${count} lead${count === 1 ? '' : 's'} to visit`;
}

export function formatStopMeta(stop: RouteStop): string {
  if (stop.scheduledAt) return formatDateTime(stop.scheduledAt);
  return stop.subtitle;
}

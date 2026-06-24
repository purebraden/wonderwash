export type QuoteStatus = 'pending' | 'contacted' | 'converted' | 'declined';
export type ClientStatus = 'lead' | 'active' | 'completed';
export type JobStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
export type PhotoType = 'before' | 'after';

export interface Service {
  id: string;
  name: string;
  description: string | null;
  base_price_cents: number | null;
  minimum_price_cents: number;
  price_per_sqft_cents: number;
  created_at: string;
}

export interface Quote {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  service_ids: string[];
  notes: string | null;
  preferred_timeframe: string | null;
  square_feet: number | null;
  estimated_price_cents: number | null;
  status: QuoteStatus;
  client_id: string | null;
  created_at: string;
}

export interface Client {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  notes: string | null;
  status: ClientStatus;
  quote_id: string | null;
  created_at: string;
}

export interface Job {
  id: string;
  client_id: string;
  scheduled_at: string;
  service_ids: string[];
  address: string;
  latitude: number | null;
  longitude: number | null;
  status: JobStatus;
  notes: string | null;
  created_at: string;
}

export interface JobPhoto {
  id: string;
  job_id: string;
  storage_path: string;
  type: PhotoType;
  taken_at: string;
  created_at: string;
}

export interface QuoteInsert {
  name: string;
  phone: string;
  email: string;
  address: string;
  latitude?: number | null;
  longitude?: number | null;
  service_ids: string[];
  notes?: string | null;
  preferred_timeframe?: string | null;
  square_feet?: number | null;
  estimated_price_cents?: number | null;
}

export interface ServicePricingUpdate {
  minimum_price_cents: number;
  price_per_sqft_cents: number;
}

export interface ClientInsert {
  name: string;
  phone: string;
  email: string;
  address: string;
  latitude?: number | null;
  longitude?: number | null;
  notes?: string | null;
  status?: ClientStatus;
  quote_id?: string | null;
}

export interface JobInsert {
  client_id: string;
  scheduled_at: string;
  service_ids: string[];
  address: string;
  latitude?: number | null;
  longitude?: number | null;
  notes?: string | null;
  status?: JobStatus;
}

export const JOB_STATUS_LABELS: Record<JobStatus, string> = {
  scheduled: 'Scheduled',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  pending: 'Pending',
  contacted: 'Contacted',
  converted: 'Converted',
  declined: 'Declined',
};

export const CLIENT_STATUS_LABELS: Record<ClientStatus, string> = {
  lead: 'Lead',
  active: 'Active',
  completed: 'Completed',
};

export type MapPinType = 'quote' | 'client' | 'job';

export interface MapPin {
  id: string;
  type: MapPinType;
  latitude: number;
  longitude: number;
  title: string;
  subtitle: string;
  address: string;
  status: string;
  notes: string | null;
  clientId?: string;
  quoteId?: string;
  jobId?: string;
}

export type RouteMode = 'jobs' | 'leads';

export interface RouteStop {
  id: string;
  title: string;
  subtitle: string;
  address: string;
  latitude: number;
  longitude: number;
  type: 'job' | 'lead';
  jobId?: string;
  clientId?: string;
  quoteId?: string;
  scheduledAt?: string;
}

import { createClient, SupabaseClient } from '@supabase/supabase-js';

export type Database = {
  public: {
    Tables: {
      services: {
        Row: import('./types').Service;
        Insert: Omit<import('./types').Service, 'id' | 'created_at'> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<import('./types').Service>;
      };
      quotes: {
        Row: import('./types').Quote;
        Insert: import('./types').QuoteInsert & {
          status?: import('./types').QuoteStatus;
        };
        Update: Partial<import('./types').Quote>;
      };
      clients: {
        Row: import('./types').Client;
        Insert: import('./types').ClientInsert;
        Update: Partial<import('./types').Client>;
      };
      jobs: {
        Row: import('./types').Job;
        Insert: import('./types').JobInsert;
        Update: Partial<import('./types').Job>;
      };
      job_photos: {
        Row: import('./types').JobPhoto;
        Insert: Omit<import('./types').JobPhoto, 'id' | 'created_at'> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<import('./types').JobPhoto>;
      };
    };
  };
};

let supabaseInstance: SupabaseClient<Database> | null = null;

export function createSupabaseClient(
  url: string,
  anonKey: string
): SupabaseClient<Database> {
  return createClient<Database>(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  });
}

export function getSupabaseClient(
  url: string,
  anonKey: string
): SupabaseClient<Database> {
  if (!supabaseInstance) {
    supabaseInstance = createSupabaseClient(url, anonKey);
  }
  return supabaseInstance;
}

export const STORAGE_BUCKETS = {
  jobPhotos: 'job-photos',
  quotePhotos: 'quote-photos',
} as const;

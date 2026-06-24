import { createClient, SupabaseClient } from '@supabase/supabase-js';

export type Database = {
  public: {
    Tables: {
      services: {
        Row: import('./types').Service;
        Insert: import('./types').Service;
        Update: import('./types').ServicePricingUpdate;
        Relationships: [];
      };
      quotes: {
        Row: import('./types').Quote;
        Insert: import('./types').QuoteInsert;
        Update: Partial<import('./types').Quote>;
        Relationships: [];
      };
      clients: {
        Row: import('./types').Client;
        Insert: import('./types').ClientInsert;
        Update: Partial<import('./types').Client>;
        Relationships: [];
      };
      jobs: {
        Row: import('./types').Job;
        Insert: import('./types').JobInsert;
        Update: Partial<import('./types').Job>;
        Relationships: [];
      };
      job_photos: {
        Row: import('./types').JobPhoto;
        Insert: import('./types').JobPhoto;
        Update: Partial<import('./types').JobPhoto>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

let supabaseInstance: SupabaseClient | null = null;

export function createSupabaseClient(url: string, anonKey: string): SupabaseClient {
  return createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  });
}

export function getSupabaseClient(url: string, anonKey: string): SupabaseClient {
  if (!supabaseInstance) {
    supabaseInstance = createSupabaseClient(url, anonKey);
  }
  return supabaseInstance;
}

export const STORAGE_BUCKETS = {
  jobPhotos: 'job-photos',
  quotePhotos: 'quote-photos',
} as const;

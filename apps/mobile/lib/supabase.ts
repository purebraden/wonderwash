import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';

function readEnv(...values: (string | undefined)[]): string {
  for (const value of values) {
    if (value) return value;
  }
  return '';
}

const supabaseUrl = readEnv(
  Constants.expoConfig?.extra?.supabaseUrl as string | undefined,
  process.env.EXPO_PUBLIC_SUPABASE_URL,
);
const supabaseAnonKey = readEnv(
  Constants.expoConfig?.extra?.supabaseAnonKey as string | undefined,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
);

const configured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = configured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : createClient('https://placeholder.supabase.co', 'placeholder-key', {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    });

export function isSupabaseConfigured(): boolean {
  return configured;
}

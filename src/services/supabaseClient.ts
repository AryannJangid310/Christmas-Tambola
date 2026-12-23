import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { APP_ENV } from '../lib/env';

let client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (!APP_ENV.isSupabaseConfigured) {
    throw new Error('Supabase credentials are not configured.');
  }
  if (!client) {
    client = createClient(APP_ENV.supabaseUrl, APP_ENV.supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    });
  }
  return client;
}

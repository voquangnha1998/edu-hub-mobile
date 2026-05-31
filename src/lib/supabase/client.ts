import 'react-native-url-polyfill/auto';

import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';

import { loadSupabaseEnv } from '../env';
import { secureStoreAdapter } from './secureStoreAdapter';

const supabaseEnv = loadSupabaseEnv();
let supabaseClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (supabaseClient) {
    return supabaseClient;
  }

  if (!supabaseEnv.isValid) {
    throw new Error(supabaseEnv.error);
  }

  supabaseClient = createClient(
    supabaseEnv.data.EXPO_PUBLIC_SUPABASE_URL,
    supabaseEnv.data.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    {
      auth: {
        autoRefreshToken: true,
        detectSessionInUrl: false,
        persistSession: true,
        storage: secureStoreAdapter,
      },
    },
  );

  return supabaseClient;
}

import Constants from 'expo-constants';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

type Extra = {
  supabaseUrl?: string;
  supabaseAnonKey?: string;
};

const extra = (Constants.expoConfig?.extra || {}) as Extra;

const url =
  (typeof process !== 'undefined' ? process.env?.EXPO_PUBLIC_SUPABASE_URL?.trim() : '') ||
  extra.supabaseUrl?.trim() ||
  '';
const anon =
  (typeof process !== 'undefined' ? process.env?.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() : '') ||
  extra.supabaseAnonKey?.trim() ||
  '';

export const isSupabaseConfigured = Boolean(url && anon);

if (!isSupabaseConfigured) {
  console.warn('[supabase] URL / anon key missing — auth will fail until configured');
}

export const supabase = createClient(url || 'https://placeholder.supabase.co', anon || 'placeholder', {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

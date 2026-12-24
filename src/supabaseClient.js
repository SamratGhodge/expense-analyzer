import { createClient } from '@supabase/supabase-js';
import { demoClient, isDemoActive } from './demoClient';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// createClient() throws when the URL is missing, which used to leave the whole
// site blank if the build ran without its secrets.
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
const realClient = isSupabaseConfigured ? createClient(supabaseUrl, supabaseAnonKey) : null;

const active = () => (realClient && !isDemoActive() ? realClient : demoClient);

export const supabase = {
  get auth() {
    return active().auth;
  },
  from: (table) => active().from(table),
};

const config = window.RAE_SUPABASE_CONFIG || {};
let clientPromise;

export function isSupabaseConfigured() {
  return /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(config.url || "") &&
    typeof config.anonKey === "string" &&
    config.anonKey.length > 20;
}

export async function getSupabaseClient() {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase is not configured. Add your project URL and publishable key in supabase-config.js.");
  }
  if (!clientPromise) {
    clientPromise = import("https://esm.sh/@supabase/supabase-js@2")
      .then(({ createClient }) => createClient(config.url, config.anonKey, {
        auth: {
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: true,
        },
      }));
  }
  return clientPromise;
}

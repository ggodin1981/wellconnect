import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
export const isSupabaseAdminConfigured = Boolean(supabaseUrl && supabaseServiceRoleKey);

let browserClient: SupabaseClient | null = null;

function createBaseClient(key: string, accessToken?: string) {
  return createClient(supabaseUrl, key, {
    auth: {
      autoRefreshToken: typeof window !== "undefined",
      persistSession: typeof window !== "undefined",
    },
    global: accessToken
      ? {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      : undefined,
  });
}

export function getSupabasePublicClient() {
  if (!isSupabaseConfigured) {
    return null;
  }

  return createBaseClient(supabaseAnonKey);
}

export function getBrowserSupabaseClient() {
  if (!isSupabaseConfigured) {
    return null;
  }

  if (!browserClient) {
    browserClient = createBaseClient(supabaseAnonKey);
  }

  return browserClient;
}

export function getSupabaseAuthClient(accessToken: string) {
  if (!isSupabaseConfigured) {
    return null;
  }

  return createBaseClient(supabaseAnonKey, accessToken);
}

export function getSupabaseAdminClient() {
  if (!isSupabaseAdminConfigured) {
    return null;
  }

  return createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

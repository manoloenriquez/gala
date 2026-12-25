// EXPO_PUBLIC_* values are inlined at build time. Missing values fail loudly in dev.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const siteUrl = process.env.EXPO_PUBLIC_SITE_URL ?? "https://gala.example";

if (!url || !anonKey) {
  throw new Error("Missing EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY — copy apps/mobile/.env.example to .env");
}

export const env = { supabaseUrl: url, supabaseAnonKey: anonKey, siteUrl } as const;

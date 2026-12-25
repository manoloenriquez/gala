export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL!,
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:4200").replace(/\/$/, ""),
};

if (!env.supabaseUrl || !env.supabaseAnonKey) {
  throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY — copy apps/web/.env.example to .env.local");
}

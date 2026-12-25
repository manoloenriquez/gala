import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@gala/database";
import { env } from "@/lib/env";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Anonymous client: the sitemap only ever lists publicly visible content.
  const db = createClient<Database>(env.supabaseUrl, env.supabaseAnonKey, { auth: { persistSession: false } });
  const [posts, places] = await Promise.all([
    db.from("posts").select("id, updated_at").eq("status", "published").order("published_at", { ascending: false }).limit(5000),
    db.from("places").select("slug, updated_at").eq("status", "active").limit(5000),
  ]);
  return [
    { url: env.siteUrl, changeFrequency: "hourly", priority: 1 },
    { url: `${env.siteUrl}/search`, changeFrequency: "daily" },
    ...(posts.data ?? []).map((p) => ({ url: `${env.siteUrl}/p/${p.id}`, lastModified: p.updated_at })),
    ...(places.data ?? []).map((p) => ({ url: `${env.siteUrl}/place/${p.slug}`, lastModified: p.updated_at })),
  ];
}

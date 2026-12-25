"use client";
import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@gala/database";
import { createGalaApi, type GalaApi } from "@gala/core";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

let api: GalaApi | null = null;

export function createClient() {
  return createBrowserClient<Database>(url, key);
}

/** Browser API for public reads (pagination) and direct-to-storage uploads. */
export function browserApi(): GalaApi {
  api ??= createGalaApi(createClient(), url);
  return api;
}

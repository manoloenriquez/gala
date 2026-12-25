"use client";
import type { AnalyticsEvent } from "@gala/validation";
import { browserApi } from "@/lib/supabase/client";

const KEY = "gala.anon";
const ROTATE_MS = 30 * 24 * 3600 * 1000;

/** A random, rotating id — no fingerprinting, no cross-site tracking, reset every 30 days. */
function anonId(): string {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const { id, at } = JSON.parse(raw) as { id: string; at: number };
      if (Date.now() - at < ROTATE_MS) return id;
    }
    const id = crypto.randomUUID();
    localStorage.setItem(KEY, JSON.stringify({ id, at: Date.now() }));
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

export function track(event: AnalyticsEvent, props: Record<string, string | number | boolean | null> = {}) {
  if (typeof window === "undefined") return;
  browserApi().track(event, "web", anonId(), props);
}

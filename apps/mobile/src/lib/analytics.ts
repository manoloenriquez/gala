import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import type { AnalyticsEvent } from "@gala/core";
import { api } from "./supabase";

// Privacy: a random install-scoped id that rotates every 30 days. No device ids, no ad ids.
const KEY = "gala.anon";
const ROTATE_MS = 30 * 24 * 3600 * 1000;
let cached: Promise<string> | null = null;

function anonId(): Promise<string> {
  cached ??= (async () => {
    try {
      const raw = await AsyncStorage.getItem(KEY);
      const parsed = raw ? (JSON.parse(raw) as { id: string; at: number }) : null;
      if (parsed && Date.now() - parsed.at < ROTATE_MS) return parsed.id;
    } catch {
      // fall through to a fresh id
    }
    const id = Crypto.randomUUID();
    await AsyncStorage.setItem(KEY, JSON.stringify({ id, at: Date.now() })).catch(() => {});
    return id;
  })();
  return cached;
}

export function track(event: AnalyticsEvent, props: Record<string, string | number | boolean | null> = {}) {
  const platform = Platform.OS === "android" ? "android" : "ios";
  void anonId().then((id) => api.track(event, platform, id, props));
}

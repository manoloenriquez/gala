import { AppState, Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import { createClient } from "@supabase/supabase-js";
import { createGalaApi, type GalaClient } from "@gala/core";
import { createChunkedStore } from "./chunked-store";
import { env } from "./env";

// Sessions live in the iOS Keychain / Android Keystore-backed SecureStore, chunked.
const secureStorage = createChunkedStore({
  getItem: (k) => SecureStore.getItemAsync(k),
  setItem: (k, v) => SecureStore.setItemAsync(k, v, { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK }),
  removeItem: (k) => SecureStore.deleteItemAsync(k),
});

// Typed via @gala/core's GalaClient (SupabaseClient<Database>), so the app needn't depend on @gala/database directly.
export const supabase = createClient(env.supabaseUrl, env.supabaseAnonKey, {
  auth: {
    storage: Platform.OS === "web" ? undefined : secureStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
}) as unknown as GalaClient;

// Only refresh tokens while the app is foregrounded (Supabase guidance for React Native).
AppState.addEventListener("change", (state) => {
  if (state === "active") supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});

export const api = createGalaApi(supabase, env.supabaseUrl);

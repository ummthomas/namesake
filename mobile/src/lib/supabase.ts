import { AppState, Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Sign-in needs these to prove the reply came to the app that asked. Hermes doesn't have them.
if (Platform.OS !== "web") {
  const g = globalThis as { crypto?: unknown };
  const had = (g.crypto ?? {}) as object;
  g.crypto = {
    ...had,
    getRandomValues: Crypto.getRandomValues,
    randomUUID: Crypto.randomUUID,
    subtle: { digest: (alg: string | { name: string }, data: BufferSource) => Crypto.digest((typeof alg === "string" ? alg : alg.name) as Crypto.CryptoDigestAlgorithm, data) },
  };
}

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;
export const SITE = (process.env.EXPO_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");
/** What's missing from .env.local, if anything. */
export const missingSetup = !url || !key || !SITE;

let client: SupabaseClient | undefined;
export function supabase() {
  if (client) return client;
  const made = createClient(url!, key!, { auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, flowType: "pkce" } });
  // timers stop while the app is in the background, so pick refreshing up again on the way back
  AppState.addEventListener("change", (s) => (s === "active" ? made.auth.startAutoRefresh() : made.auth.stopAutoRefresh()));
  return (client = made);
}

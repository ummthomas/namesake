import * as Apple from "expo-apple-authentication";
import * as Crypto from "expo-crypto";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { supabase } from "./supabase";

const cancelled = (e: unknown) => (e as { code?: string }).code === "ERR_REQUEST_CANCELED";

/** Google, in the system's sign-in window. Resolves quietly if they close it. */
export async function signInWithGoogle() {
  const sb = supabase();
  const redirectTo = Linking.createURL("auth/callback");
  const { data, error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo, skipBrowserRedirect: true, queryParams: { prompt: "select_account" } } });
  if (error) throw error;
  const back = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (back.type !== "success") return;
  const { queryParams } = Linking.parse(back.url);
  const code = queryParams?.code;
  if (typeof code !== "string") throw new Error(String(queryParams?.error_description ?? "Google didn't finish signing you in"));
  const { error: failed } = await sb.auth.exchangeCodeForSession(code);
  if (failed) throw failed;
}

/** Apple's own sheet. Apple gives the name once, the first time, so it's saved straight away. */
export async function signInWithApple() {
  const sb = supabase();
  const nonce = Crypto.randomUUID();
  try {
    const c = await Apple.signInAsync({
      requestedScopes: [Apple.AppleAuthenticationScope.FULL_NAME, Apple.AppleAuthenticationScope.EMAIL],
      nonce: await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, nonce),
    });
    if (!c.identityToken) throw new Error("Apple didn't finish signing you in");
    const { data, error } = await sb.auth.signInWithIdToken({ provider: "apple", token: c.identityToken, nonce });
    if (error) throw error;
    const name = [c.fullName?.givenName, c.fullName?.familyName].filter(Boolean).join(" ");
    if (name) await sb.from("profiles").update({ display_name: name }).eq("id", data.user.id);
  } catch (e) {
    if (!cancelled(e)) throw e;
  }
}

/** Asks Apple for a one-time code, so the server can cut the link with Apple when an account is deleted. Null if they cancel. */
export async function appleCode(): Promise<string | null> {
  try {
    return (await Apple.signInAsync()).authorizationCode;
  } catch (e) {
    if (cancelled(e)) return null;
    throw e;
  }
}

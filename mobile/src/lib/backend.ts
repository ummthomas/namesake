import type { SupabaseClient } from "@supabase/supabase-js";
import { getLocales } from "expo-localization";
import { DEFAULT_PREFS, type Filters } from "@/lib/filters";
import { homeGeo } from "@/lib/home-geo";
import type { Draft } from "@/lib/lookup";
import { loadPairs } from "@/lib/pairs";
import type { Geo, NameCard, PairView } from "@/lib/types";
import { appleCode } from "./sign-in";
import { SITE, supabase } from "./supabase";

export interface Me {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  voice: string;
  /** How they sign in. */
  via: "Google" | "Apple";
}
export interface Invite {
  token: string;
  inviter_name: string | null;
  inviter_avatar: string | null;
}
export interface InvitePreview {
  inviter_name: string | null;
  inviter_avatar: string | null;
  invitee_name: string | null;
  status: string;
}
export interface Lookup {
  name: string;
  known: NameCard | null;
  draft: Draft;
}
export interface Account {
  me: Me;
  pairs: PairView[];
  activeId: string | null;
  geos: Geo[];
  home?: string;
  invites: Invite[];
}
export type Stats = Record<string, { swipes: number; likes: number; ratings: number }>;

/** Everything the screens need from outside. The demo has its own: see demo/backend.ts. */
export interface Backend {
  sb: SupabaseClient;
  load: () => Promise<Account>;
  prefs: (pairId: string) => Promise<Filters>;
  stats: (pairs: PairView[]) => Promise<Stats>;
  preview: (token: string) => Promise<InvitePreview | null>;
  /** Null if that isn't a name. */
  lookup: (name: string) => Promise<Lookup | null>;
  signOut: () => Promise<void>;
  /** False if they changed their mind. */
  deleteAccount: (me: Me) => Promise<boolean>;
}

/** Calls the website as the signed-in person. */
async function site(path: string, init?: RequestInit) {
  const { data } = await supabase().auth.getSession();
  return fetch(`${SITE}${path}`, { ...init, headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` } });
}

/** Where they are, for popularity: from their connection if the site can tell, otherwise the phone's region. */
async function whereabouts(geos: Geo[]) {
  try {
    const stop = new AbortController();
    const t = setTimeout(() => stop.abort(), 2500);
    const r = await fetch(`${SITE}/api/home`, { signal: stop.signal }).finally(() => clearTimeout(t));
    if (r.ok) {
      const { country, region } = (await r.json()) as { country: string | null; region: string | null };
      if (country) return homeGeo(country, region, geos);
    }
  } catch {}
  return homeGeo(getLocales()[0]?.regionCode ?? null, null, geos);
}

export const live: Backend = {
  get sb() {
    return supabase();
  },
  async load() {
    const sb = supabase();
    const { data: auth, error } = await sb.auth.getSession();
    const user = auth.session?.user;
    if (error || !user) throw error ?? new Error("signed out");
    const [profile, pairs, geos, invites] = await Promise.all([
      sb.from("profiles").select("display_name, avatar_url, email, voice, active_pair_id").eq("id", user.id).single(),
      loadPairs(sb as never, user.id),
      sb.from("geos").select("code, label, flag, sort, first_year, last_year").not("first_year", "is", null).order("sort"),
      sb.rpc("my_pending_invites"),
    ]);
    if (profile.error) throw profile.error;
    if (geos.error) throw geos.error;
    const p = profile.data;
    const places = (geos.data ?? []) as Geo[];
    return {
      me: { id: user.id, name: p.display_name ?? "", email: p.email ?? user.email ?? "", avatar: p.avatar_url ?? null, voice: p.voice ?? "", via: user.app_metadata.provider === "apple" ? "Apple" : "Google" },
      pairs,
      activeId: (pairs.find((x) => x.id === p.active_pair_id) ?? pairs[0])?.id ?? null,
      geos: places,
      home: await whereabouts(places),
      invites: (invites.data ?? []) as Invite[],
    };
  },
  async prefs(pairId) {
    const { data: auth } = await supabase().auth.getSession();
    const { data } = await supabase().from("member_prefs").select("*").eq("pair_id", pairId).eq("user_id", auth.session?.user.id ?? "").maybeSingle();
    return { ...DEFAULT_PREFS, ...data };
  },
  async stats(pairs) {
    const sb = supabase();
    const { data: auth } = await sb.auth.getSession();
    const id = auth.session?.user.id ?? "";
    const rows = await Promise.all(
      pairs.map(async (p) => {
        const count = (table: string) => sb.from(table).select("name_id", { count: "exact", head: true }).eq("pair_id", p.id).eq("user_id", id);
        const [all, liked, rated] = await Promise.all([count("swipes"), count("swipes").eq("liked", true), count("ratings")]);
        return [p.id, { swipes: all.count ?? 0, likes: liked.count ?? 0, ratings: rated.count ?? 0 }] as const;
      })
    );
    return Object.fromEntries(rows);
  },
  async preview(token) {
    const { data, error } = await supabase().rpc("invite_preview", { p_token: token });
    if (error) throw error;
    return (data as InvitePreview[] | null)?.[0] ?? null;
  },
  async lookup(name) {
    const r = await site(`/api/lookup?name=${encodeURIComponent(name)}`);
    if (r.status === 400) return null;
    if (!r.ok) throw new Error("lookup failed");
    return (await r.json()) as Lookup;
  },
  async signOut() {
    await supabase().auth.signOut({ scope: "local" });
  },
  async deleteAccount(me) {
    const code = me.via === "Apple" ? await appleCode() : null;
    if (me.via === "Apple" && !code) return false;
    const r = await site("/api/account", { method: "DELETE", body: JSON.stringify({ appleCode: code }) });
    if (!r.ok) throw new Error(((await r.json().catch(() => ({}))) as { error?: string }).error ?? "Couldn't delete your account");
    await supabase().auth.signOut({ scope: "local" });
    return true;
  },
};

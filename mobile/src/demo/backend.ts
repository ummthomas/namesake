import type { SupabaseClient } from "@supabase/supabase-js";
import { GEOS, testDatabase } from "@/app/preview/account/database";
import type { SampleName } from "@/app/preview/account/names";
import { DEFAULT_PREFS } from "@/lib/filters";
import type { Backend, Lookup } from "~/lib/backend";
import names from "./names.json";

/** The website's pretend account, for trying the app without signing in. Left out of real builds: see lib/session.tsx. */
export function demoBackend(): Backend {
  const db = testDatabase(names as SampleName[]);
  const at = (globalThis as { location?: Location }).location;
  if (at?.search === "?new") db.startNew(); // localhost:8090/?new is someone who's just signed up, with an invite waiting
  else if (!db.activeId()) db.startUsed();
  (globalThis as { demo?: unknown }).demo = db; // so Sam can be told what to do from the console
  return {
    sb: db.client as unknown as SupabaseClient,
    load: async () => ({ me: { ...db.me(), via: "Google" }, pairs: db.pairs(), activeId: db.activeId(), geos: GEOS, home: "ew", invites: db.invites() }),
    prefs: async () => ({ ...DEFAULT_PREFS, ...db.prefs() }),
    stats: async () => db.pairStats(),
    preview: async (token) => (token === "from-sam" ? { inviter_name: "Sam Sample", inviter_avatar: null, invitee_name: "Alex", status: db.invites().length ? "open" : "accepted" } : null),
    lookup: async (name) => (await db.rpc("lookup_name", { p_name: name })).data as Lookup,
    signOut: async () => {},
    deleteAccount: async () => {
      db.startNew();
      return true;
    },
  };
}

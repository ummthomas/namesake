import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Account, Backend } from "./backend";
import { live } from "./backend";
import { missingSetup, supabase } from "./supabase";

const DEMO = process.env.EXPO_PUBLIC_DEMO === "1";
let backend: Backend = live;
let demoLeft = () => {}; // the demo has no auth to say someone signed out
if (process.env.EXPO_PUBLIC_DEMO === "1") {
  const demo = (require("~/demo/backend") as typeof import("~/demo/backend")).demoBackend();
  backend = { ...demo, signOut: async () => demoLeft(), deleteAccount: async (me) => (await demo.deleteAccount(me)) && (demoLeft(), true) };
}

interface Session {
  backend: Backend;
  /** Null until the phone has been checked for a saved sign-in. */
  signedIn: boolean | null;
  account: Account | null;
  /** Their account couldn't be loaded. */
  failed: boolean;
  /** Loads the account again, after anything that changes who they are or their pairs. */
  refresh: () => Promise<Account | null>;
}
const Ctx = createContext<Session | null>(null);
export const useSession = () => useContext(Ctx)!;
/** For screens only shown to someone whose account has loaded. */
export const useAccount = () => useSession().account!;

export function SessionProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null | undefined>(DEMO ? "demo" : missingSetup ? null : undefined);
  const [account, setAccount] = useState<Account | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (DEMO)
      demoLeft = () => {
        setUserId(null);
        setAccount(null);
      };
    if (DEMO || missingSetup) return;
    // fires once with whatever is saved, then on every sign-in and sign-out
    const { data } = supabase().auth.onAuthStateChange((_, session) => {
      setUserId(session?.user.id ?? null);
      if (!session) setAccount(null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const refresh = useCallback(async () => {
    setFailed(false);
    try {
      const a = await backend.load();
      setAccount(a);
      return a;
    } catch {
      setFailed(true);
      return null;
    }
  }, []);
  useEffect(() => {
    if (userId) void refresh();
  }, [userId, refresh]);

  const value = useMemo(() => ({ backend, signedIn: userId === undefined ? null : !!userId, account, failed, refresh }), [userId, account, failed, refresh]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";
import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js";
import { DEFAULT_PREFS, ORIGINS, sameFilters } from "@/lib/filters";
import { firstName, type Gender, type NameCard, type PairView, type Popularity, type Prefs, type Rec } from "@/lib/types";
import { useToast } from "~/components/Toast";
import type { Account } from "~/lib/backend";
import { cheer } from "~/lib/haptics";
import { useSession } from "~/lib/session";

/*
 * One pair's names, swipes, matches and ratings, kept live. The same rules as the website's NamesakeApp.tsx:
 * when one changes, change the other.
 */
export type Ratings = Record<string, { me?: number; partner?: number }>;
type DeckRow = NameCard & { remaining: number };
type Change = RealtimePostgresChangesPayload<Record<string, unknown>>;
const NAME_COLS = "id, name, gender, origin, pron, meaning, say, curated, best_rank, geos, short_forms";
type Recs = Record<string, Rec & { gender: Gender; origin: string | null; pron: string | null; meaning: string | null }>;
/** Full popularity by name id: missing until it arrives, null if it couldn't be loaded. */
type Pops = Record<string, Popularity[] | null>;

const withRec = (n: NameCard, recs: Recs): NameCard => {
  const r = recs[n.id];
  return r ? { ...n, gender: r.gender, origin: r.origin ?? n.origin, pron: r.pron ?? n.pron, meaning: r.meaning ?? n.meaning, rec: { by: r.by, note: r.note } } : n;
};
/** The deck's own popularity only covers the filters' places and years, so the full record takes over once it's here. */
const withPop = (n: NameCard, pops: Pops): NameCard => {
  const full = pops[n.id];
  const own = n.popularity ?? [];
  if (!full) return { ...n, popularity: own, popularityIs: full === null ? "failed" : "loading" };
  return { ...n, popularity: full.length ? full.map((p) => ({ ...p, trend: own.find((x) => x.geo === p.geo)?.trend })) : own, popularityIs: undefined };
};
/** New names go to the back, except recommendations, which come up right after the card on screen. */
const mergeDeck = (queue: NameCard[], rows: NameCard[]) => {
  const have = new Set(queue.map((n) => n.id));
  const fresh = rows.filter((r) => !have.has(r.id));
  if (!queue.length) return fresh;
  const lead = 1 + queue.slice(1).findIndex((n) => !n.rec);
  const at = lead > 0 ? lead : queue.length;
  return [...queue.slice(0, at), ...fresh.filter((r) => r.rec), ...queue.slice(at), ...fresh.filter((r) => !r.rec)];
};

export function usePair(account: Account, pair: PairView) {
  const { backend, refresh } = useSession();
  const toast = useToast();
  const { sb } = backend;
  const { me, geos } = account;
  const partnerName = pair.partner ? firstName(pair.partner.display_name) : "your partner";

  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [partnerPrefs, setPartnerPrefs] = useState<Prefs | null>(null);
  const [queue, setQueue] = useState<NameCard[]>([]);
  const [remaining, setRemaining] = useState(0);
  const [loadingDeck, setLoadingDeck] = useState(true);
  const [loadingPair, setLoadingPair] = useState(true);
  const [failed, setFailed] = useState(false);
  const [history, setHistory] = useState<{ n: NameCard; yes: boolean }[]>([]);
  const [rawLikes, setLikes] = useState<NameCard[]>([]);
  const [rawMatches, setMatches] = useState<NameCard[]>([]);
  const [recs, setRecs] = useState<Recs>({});
  const [pops, setPops] = useState<Pops>({});
  const [ratings, setRatings] = useState<Ratings>({});
  /** Matches being celebrated: live ones, or those made while the member was away. */
  const [moment, setMoment] = useState<{ names: NameCard[]; away: boolean } | null>(null);
  const [fresh, setFresh] = useState<string[]>([]);
  const announced = useRef(new Set<string>()); // so the live event and a refresh can't both celebrate a match
  const fetching = useRef(false);
  const alive = useRef(true); // the screen is keyed by pair, so switching pairs leaves this one behind
  useEffect(() => {
    alive.current = true;
    return () => void (alive.current = false);
  }, []);

  const deck = useMemo(() => queue.map((n) => withPop(n, pops)), [queue, pops]);
  const full = useCallback((n: NameCard) => withRec(withPop(n, pops), recs), [pops, recs]);
  const likes = useMemo(() => rawLikes.map(full), [rawLikes, full]);
  const matches = useMemo(() => rawMatches.map(full), [rawMatches, full]);

  // ---------------------------------------------------------- loading
  /** Runs alongside whatever is showing the names. Never wait for it: it can be slow, or fail. */
  const loadPops = useCallback(
    async (rows: NameCard[]) => {
      const ids = [...new Set(rows.map((r) => r.id))];
      if (!ids.length) return;
      const { data, error } = await sb.rpc("name_popularity", { p_ids: ids });
      if (error) return setPops((old) => ({ ...old, ...Object.fromEntries(ids.map((id) => [id, old[id] ?? null])) }));
      const by: Pops = Object.fromEntries(ids.map((id) => [id, []]));
      for (const p of (data ?? []) as (Popularity & { name_id: string })[]) by[p.name_id]?.push(p);
      setPops((old) => ({ ...old, ...by }));
    },
    [sb]
  );

  const loadRecs = useCallback(async () => {
    const { data } = await sb.from("suggestions").select("name_id, added_by, gender, origin, pron, meaning, note").eq("pair_id", pair.id);
    if (!data) return;
    setRecs(Object.fromEntries((data as Record<string, string>[]).map((r) => [r.name_id, { by: r.added_by, note: r.note, gender: r.gender as Gender, origin: r.origin, pron: r.pron, meaning: r.meaning }])));
  }, [sb, pair.id]);

  const topUp = useCallback(
    async (current: NameCard[], reset = false) => {
      if (fetching.current) return;
      fetching.current = true;
      const { data, error } = await sb.rpc("get_deck", { p_pair: pair.id, p_limit: 30, p_exclude: reset ? [] : current.map((n) => n.id) });
      fetching.current = false;
      if (!alive.current) return;
      setLoadingDeck(false);
      setFailed(!!error);
      if (error) return toast("Couldn't load names. Check your connection.");
      const rows = (data ?? []) as DeckRow[];
      void loadPops(rows);
      setRemaining(rows[0]?.remaining != null ? Number(rows[0].remaining) + (reset ? 0 : current.length) : reset ? 0 : current.length);
      setQueue((q) => mergeDeck(reset ? [] : q, rows));
    },
    [sb, pair.id, toast, loadPops]
  );

  const announce = useCallback((names: NameCard[], away: boolean) => {
    const news = names.filter((n) => !announced.current.has(n.id));
    if (!news.length) return;
    const ids = news.map((n) => n.id);
    ids.forEach((id) => announced.current.add(id));
    setFresh((f) => (away ? ids : [...f, ...ids]));
    setMoment((m) => (m ? { ...m, names: [...m.names, ...news] } : { names: news, away }));
  }, []);

  /** Their matches, bringing up any they haven't been shown yet. */
  const loadMatches = useCallback(async () => {
    const [mt, mv] = await Promise.all([
      sb.from("matches").select(`matched_at, names(${NAME_COLS})`).eq("pair_id", pair.id).order("matched_at", { ascending: false }),
      sb.from("match_views").select("name_id").eq("pair_id", pair.id).eq("user_id", me.id),
    ]);
    if (!mt.data || !alive.current) return;
    const rows = (mt.data as unknown as { names: NameCard }[]).map((r) => r.names).filter(Boolean);
    setMatches(rows);
    void loadPops(rows);
    const ids = new Set(rows.map((n) => n.id));
    announced.current.forEach((id) => ids.has(id) || announced.current.delete(id));
    if (!mv.data) return; // can't tell what's new
    const viewed = new Set((mv.data as { name_id: string }[]).map((v) => v.name_id));
    announce(rows.filter((n) => !viewed.has(n.id)), true);
  }, [me.id, pair.id, sb, loadPops, announce]);

  const markSeen = useCallback(
    async (ids: string[]) => {
      // if this fails they come up again next time, which is fine
      await sb.from("match_views").upsert(ids.map((name_id) => ({ pair_id: pair.id, user_id: me.id, name_id })), { onConflict: "pair_id,user_id,name_id", ignoreDuplicates: true });
    },
    [me.id, pair.id, sb]
  );

  const loadRatings = useCallback(async () => {
    const { data } = await sb.from("ratings").select("user_id, name_id, stars").eq("pair_id", pair.id);
    if (!data) return;
    const r: Ratings = {};
    for (const x of data as { user_id: string; name_id: string; stars: number }[]) (r[x.name_id] ??= {})[x.user_id === me.id ? "me" : "partner"] = x.stars;
    setRatings(r);
  }, [sb, pair.id, me.id]);

  // iOS drops the live connection in the background, so catch up whenever the app is back on screen.
  useEffect(() => {
    let away = false;
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "background") away = true;
      if (s !== "active" || !away) return;
      away = false;
      void loadMatches();
      void loadRatings();
      if (!pair.partner) void refresh(); // they may have joined
    });
    return () => sub.remove();
  }, [loadMatches, loadRatings, refresh, pair.partner]);

  const loadPair = useCallback(async () => {
    const [pr, lk] = await Promise.all([
      sb.from("member_prefs").select("*").eq("pair_id", pair.id),
      sb.from("swipes").select(`created_at, names(${NAME_COLS})`).eq("pair_id", pair.id).eq("user_id", me.id).eq("liked", true).order("created_at", { ascending: false }),
      loadRatings(),
      loadRecs(),
      loadMatches(),
    ]);
    if (!alive.current) return;
    setHistory([]);
    const rows = (pr.data ?? []) as (Prefs & { user_id: string })[];
    const mine = rows.find((p) => p.user_id === me.id);
    const theirs = rows.find((p) => p.user_id !== me.id);
    if (mine) setPrefs({ ...DEFAULT_PREFS, ...mine });
    setPartnerPrefs(theirs ? { ...DEFAULT_PREFS, ...theirs } : null);
    const liked = ((lk.data ?? []) as unknown as { names: NameCard }[]).map((r) => r.names).filter(Boolean);
    setLikes(liked);
    void loadPops(liked);
    setLoadingPair(false);
    await topUp([], true);
  }, [pair.id, me.id, sb, topUp, loadRecs, loadPops, loadMatches, loadRatings]);
  useEffect(() => void loadPair(), [loadPair]);

  const retry = useCallback(() => {
    setLoadingDeck(true);
    void loadPair();
  }, [loadPair]);

  // ---------------------------------------------------------- live changes
  const queueRef = useRef(queue);
  const partnerPrefsRef = useRef(partnerPrefs);
  useEffect(() => {
    queueRef.current = queue;
    partnerPrefsRef.current = partnerPrefs;
  });
  useEffect(() => {
    const pid = pair.id;
    const mineOnly = { schema: "public", filter: `pair_id=eq.${pid}` } as const;
    const partnerFilters = (payload: Change) => {
      const row = payload.new as unknown as Prefs & { user_id: string };
      if (row.user_id === me.id) return;
      const next = { ...DEFAULT_PREFS, ...row };
      const before = partnerPrefsRef.current;
      setPartnerPrefs(next);
      // the row also holds their shortlist minimum, which isn't worth a mention
      if (before && !sameFilters(before, next, geos, ORIGINS)) toast(`${partnerName} changed their filters`);
    };
    const partnerRating = (raw: unknown, deleted: boolean) => {
      const row = raw as { pair_id?: string; user_id?: string; name_id?: string; stars?: number };
      if (row.pair_id !== pid || !row.name_id || !row.user_id || row.user_id === me.id) return;
      setRatings((r) => ({ ...r, [row.name_id!]: { ...r[row.name_id!], partner: deleted ? undefined : row.stars } }));
    };
    const ch = sb
      .channel(`pair:${pid}`)
      .on("postgres_changes", { ...mineOnly, event: "INSERT", table: "matches" }, async (payload: Change) => {
        const { data } = await sb.from("names").select(NAME_COLS).eq("id", (payload.new as { name_id: string }).name_id).single();
        if (!data || !alive.current) return;
        const n = data as unknown as NameCard;
        void loadPops([n]);
        setMatches((m) => (m.some((x) => x.id === n.id) ? m : [n, ...m]));
        if (AppState.currentState === "background") return; // it'll be waiting when they're back
        cheer();
        announce([n], false);
      })
      // DELETE events can't be filtered. The old row carries its key, which is enough to check the pair.
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "matches" }, (payload: Change) => {
        const old = payload.old as { pair_id?: string; name_id?: string };
        if (old.pair_id !== pid || !old.name_id) return;
        announced.current.delete(old.name_id);
        setMatches((m) => m.filter((x) => x.id !== old.name_id));
      })
      .on("postgres_changes", { ...mineOnly, event: "INSERT", table: "ratings" }, (p: Change) => partnerRating(p.new, false))
      .on("postgres_changes", { ...mineOnly, event: "UPDATE", table: "ratings" }, (p: Change) => partnerRating(p.new, false))
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "ratings" }, (p: Change) => partnerRating(p.old, true))
      .on("postgres_changes", { ...mineOnly, event: "INSERT", table: "member_prefs" }, partnerFilters)
      .on("postgres_changes", { ...mineOnly, event: "UPDATE", table: "member_prefs" }, partnerFilters)
      .on("postgres_changes", { ...mineOnly, event: "INSERT", table: "suggestions" }, (payload: Change) => {
        void loadRecs();
        if ((payload.new as { added_by: string }).added_by === me.id) return;
        toast(`${partnerName} recommended a name`);
        void topUp(queueRef.current);
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "suggestions" }, (payload: Change) => {
        const old = payload.old as { pair_id?: string; name_id?: string };
        if (old.pair_id !== pid) return;
        void loadRecs();
        setQueue((q) => q.filter((n) => n.id !== old.name_id || !n.rec));
      })
      .on("postgres_changes", { ...mineOnly, event: "INSERT", table: "pair_members" }, (payload: Change) => {
        if ((payload.new as { user_id: string }).user_id === me.id) return;
        toast("Your partner just joined!");
        void refresh();
      })
      .subscribe();
    return () => void sb.removeChannel(ch);
  }, [pair.id, me.id, partnerName, geos, sb, toast, refresh, topUp, loadRecs, loadPops, announce]);

  // ---------------------------------------------------------- actions
  const decide = useCallback(
    async (n: NameCard, yes: boolean) => {
      const rest = queueRef.current.filter((x) => x.id !== n.id);
      setQueue(rest);
      setRemaining((r) => Math.max(0, r - 1));
      setHistory((h) => [...h.slice(-49), { n, yes }]);
      if (yes) setLikes((l) => [n, ...l.filter((x) => x.id !== n.id)]);
      if (rest.length < 8) void topUp(rest);
      const { error } = await sb.from("swipes").upsert({ pair_id: pair.id, user_id: me.id, name_id: n.id, liked: yes });
      if (error) toast("Couldn't save that swipe. Check your connection.");
    },
    [sb, pair.id, me.id, topUp, toast]
  );

  const undo = useCallback(async () => {
    const last = history[history.length - 1];
    if (!last) return;
    setHistory((h) => h.slice(0, -1));
    setQueue((q) => [last.n, ...q.filter((x) => x.id !== last.n.id)]);
    setRemaining((r) => r + 1);
    if (last.yes) setLikes((l) => l.filter((x) => x.id !== last.n.id));
    const { error } = await sb.from("swipes").delete().match({ pair_id: pair.id, user_id: me.id, name_id: last.n.id });
    if (error) toast("Couldn't undo that. Check your connection.");
  }, [history, sb, pair.id, me.id, toast]);

  const unlike = useCallback(
    async (n: NameCard) => {
      setLikes((l) => l.filter((x) => x.id !== n.id));
      setMatches((m) => m.filter((x) => x.id !== n.id));
      const { error } = await sb.from("swipes").update({ liked: false }).match({ pair_id: pair.id, user_id: me.id, name_id: n.id });
      toast(error ? `Couldn't remove ${n.name}. Check your connection.` : `${n.name} removed`);
    },
    [sb, pair.id, me.id, toast]
  );

  const rate = useCallback(
    async (n: NameCard, stars: number | null) => {
      setRatings((r) => ({ ...r, [n.id]: { ...r[n.id], me: stars ?? undefined } }));
      const { error } = stars
        ? await sb.from("ratings").upsert({ pair_id: pair.id, user_id: me.id, name_id: n.id, stars, updated_at: new Date().toISOString() })
        : await sb.from("ratings").delete().match({ pair_id: pair.id, user_id: me.id, name_id: n.id });
      if (error) toast("Couldn't save that rating");
    },
    [sb, pair.id, me.id, toast]
  );

  const savePrefs = useCallback(
    async (p: Prefs) => {
      setPrefs(p);
      setLoadingDeck(true);
      setQueue([]);
      setHistory([]);
      const { error } = await sb.from("member_prefs").upsert({ pair_id: pair.id, user_id: me.id, ...p });
      if (error) toast("Couldn't save filters");
      await topUp([], true);
    },
    [sb, pair.id, me.id, topUp, toast]
  );
  const setMin = useCallback(
    (final_min: number) => {
      setPrefs((p) => ({ ...p, final_min }));
      void sb.from("member_prefs").update({ final_min }).match({ pair_id: pair.id, user_id: me.id }).then(() => {});
    },
    [sb, pair.id, me.id]
  );

  /** After the member adds or takes out recommendations: refresh their likes and matches, leaving the deck where it is. */
  const recsChanged = useCallback(
    async (added: string[], removed?: string) => {
      const out = new Set([...added, ...(removed ? [removed] : [])]);
      setQueue((q) => q.filter((n) => !out.has(n.id)));
      if (removed) {
        setLikes((l) => l.filter((n) => n.id !== removed));
        setMatches((m) => m.filter((n) => n.id !== removed));
      }
      await loadRecs();
      if (!added.length) return;
      const { data } = await sb.from("names").select(NAME_COLS).in("id", added);
      const rows = (data ?? []) as unknown as NameCard[];
      void loadPops(rows);
      setLikes((l) => [...rows, ...l.filter((n) => !out.has(n.id))]);
    },
    [sb, loadRecs, loadPops]
  );

  return {
    partnerName, prefs, partnerPrefs, deck, remaining, loadingDeck, loadingPair, failed, retry, canUndo: history.length > 0, likes, matches, recs, ratings, fresh,
    moment: moment && { ...moment, names: moment.names.map(full) },
    closeMoment: useCallback(() => setMoment(null), []),
    markSeen, decide, undo, unlike, rate, savePrefs, setMin, recsChanged,
  };
}
export type Pair = ReturnType<typeof usePair>;

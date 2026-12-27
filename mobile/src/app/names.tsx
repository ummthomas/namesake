import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { filterSummary, ORIGINS, partnerNote, sameFilters } from "@/lib/filters";
import { pairLabel, type PairView, type Person } from "@/lib/types";
import { Scallops, SkyPage } from "~/components/Blanket";
import { ChevronDown, DeckIcon, GearIcon, MatchesIcon, PlusIcon, RibbonIcon, StarIcon } from "~/components/icons";
import { IconBtn, Txt } from "~/components/ui";
import { NamesCtx } from "~/features/Card";
import FilterSheet from "~/features/FilterSheet";
import { FinalView, finalNames, MatchesView, RateView, type View4 } from "~/features/ListViews";
import MatchMoment from "~/features/MatchMoment";
import PairSheet, { PairAvatars } from "~/features/PairSwitcher";
import RecommendSheet from "~/features/RecommendSheet";
import SwipeView from "~/features/SwipeView";
import { usePair } from "~/features/usePair";
import type { Account } from "~/lib/backend";
import { tick } from "~/lib/haptics";
import { useSession } from "~/lib/session";
import { FELT, useTheme } from "~/theme";

export default function Names() {
  const { account } = useSession();
  const { visit } = useLocalSearchParams<{ visit?: string }>(); // changes when filters or swipes were reset elsewhere
  if (!account) return null;
  const pair = account.pairs.find((p) => p.id === account.activeId) ?? account.pairs[0];
  return pair ? <PairScreen key={`${pair.id}${visit ?? ""}`} account={account} pair={pair} /> : <Redirect href="/onboarding" />;
}

function PairScreen({ account, pair }: { account: Account; pair: PairView }) {
  const t = useTheme();
  const { top, bottom } = useSafeAreaInsets();
  const { backend, refresh } = useSession();
  const { me, pairs, geos } = account;
  const p = usePair(account, pair);
  const [view, setView] = useState<View4>("swipe");
  const [sheet, setSheet] = useState<"filters" | "recommend" | "pairs" | null>(null);
  const close = () => setSheet(null);

  const ctx = useMemo(() => {
    const people: Person[] = [{ id: me.id, display_name: me.name, avatar_url: me.avatar }, ...(pair.partner ? [pair.partner] : [])];
    return { geos: Object.fromEntries(geos.map((g) => [g.code, g])), home: account.home, meId: me.id, people: Object.fromEntries(people.map((x) => [x.id, x])) };
  }, [me, pair.partner, geos, account.home]);

  // null: nothing to show. Empty: on its way.
  const matched = !p.partnerPrefs || sameFilters(p.prefs, p.partnerPrefs, geos, ORIGINS);
  const partnerLine = !pair.partner ? null : p.loadingPair ? "" : !p.partnerPrefs ? null : partnerNote(matched, p.partnerName);
  const go = (v: View4) => {
    if (v !== view) tick();
    setView(v);
  };
  const tabs = [
    { id: "swipe", label: "Swipe", Icon: DeckIcon, badge: 0, bg: "", ink: "" },
    { id: "matches", label: "Matches", Icon: MatchesIcon, badge: p.matches.length, bg: t.primary, ink: t.onPrimary },
    { id: "rate", label: "Rate", Icon: StarIcon, badge: p.matches.filter((n) => !p.ratings[n.id]?.me).length, bg: FELT.lilac, ink: FELT.onFelt },
    { id: "final", label: "Shortlist", Icon: RibbonIcon, badge: finalNames(p.matches, p.ratings, p.prefs.final_min).length, bg: FELT.butter, ink: FELT.onFelt },
  ] as const;

  return (
    <NamesCtx.Provider value={ctx}>
      <SkyPage>
        <View style={{ flex: 1, paddingTop: top }} accessibilityElementsHidden={!!p.moment || !!sheet} importantForAccessibility={p.moment || sheet ? "no-hide-descendants" : "auto"}>
          <View style={{ height: 52, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 10 }}>
            <Pressable onPress={() => setSheet("pairs")} accessibilityRole="button" accessibilityLabel={`${pairLabel(pair)}. Switch pair`} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, flexShrink: 1, paddingLeft: 4, paddingRight: 10, borderRadius: 22, backgroundColor: pressed ? t.tap : "transparent" })}>
              <PairAvatars me={me} pair={pair} ring={t.sky} />
              <Txt size={16} weight="600" numberOfLines={1} style={{ flexShrink: 1 }}>{pairLabel(pair)}</Txt>
              <ChevronDown size={14} color={t.skyMuted} />
            </Pressable>
            <View style={{ flexDirection: "row" }}>
              <IconBtn label="Recommend a name" onPress={() => setSheet("recommend")}><PlusIcon size={24} color={t.ink} /></IconBtn>
              <IconBtn label="Settings" onPress={() => router.push("/settings")}><GearIcon size={22} color={t.ink} /></IconBtn>
            </View>
          </View>

          <View style={{ flex: 1 }}>
            {view === "swipe" && <SwipeView pair={p} filters={p.loadingPair ? "" : filterSummary(p.prefs, geos)} partnerFilters={partnerLine} mismatch={!matched} onFilters={() => setSheet("filters")} onShowLikes={() => go("matches")} />}
            {view === "matches" && <MatchesView pair={p} go={go} hasPartner={!!pair.partner} />}
            {view === "rate" && <RateView pair={p} go={go} />}
            {view === "final" && <FinalView pair={p} go={go} />}
          </View>

          <View accessibilityRole="tablist" style={{ flexDirection: "row", backgroundColor: t.card, paddingTop: 9, paddingHorizontal: 8, paddingBottom: Math.max(bottom - 6, 6) }}>
            <Scallops />
            {tabs.map(({ id, label, Icon, badge, bg, ink }) => {
              const on = view === id;
              return (
                <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={badge ? `${label}, ${badge}` : label} onPress={() => go(id)} style={{ flex: 1, height: 54, alignItems: "center", justifyContent: "center", gap: 2 }}>
                  <Icon size={26} on={on} color={on ? t.ink : t.muted} />
                  <Txt size={11} weight="600" color={on ? t.ink : t.muted} maxFontSizeMultiplier={1.1}>{label}</Txt>
                  {!!badge && <View style={{ position: "absolute", top: 3, left: "50%", marginLeft: 6, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 5, backgroundColor: bg, alignItems: "center", justifyContent: "center" }}><Txt size={11.5} weight="700" color={ink} maxFontSizeMultiplier={1}>{badge}</Txt></View>}
                </Pressable>
              );
            })}
          </View>
        </View>

        <PairSheet open={sheet === "pairs"} me={me} pairs={pairs} active={pair} onClose={close} onSwitch={async (id) => {
          await backend.sb.from("profiles").update({ active_pair_id: id }).eq("id", me.id);
          await refresh();
        }} />
        <FilterSheet open={sheet === "filters"} prefs={p.prefs} partner={pair.partner} partnerPrefs={p.partnerPrefs} geos={geos} onClose={close} onApply={(next) => {
          close();
          setView("swipe");
          void p.savePrefs(next);
        }} />
        <RecommendSheet open={sheet === "recommend"} pairId={pair.id} partnerName={pair.partner ? p.partnerName : null} inDeck={p.recs} onClose={close} onChanged={p.recsChanged} />

        {p.moment && (
          <MatchMoment
            key={p.moment.names[0].id}
            {...p.moment}
            me={me.name}
            partner={pair.partner?.display_name}
            partnerName={p.partnerName}
            onSeen={p.markSeen}
            onRate={p.rate}
            onClose={p.closeMoment}
            onList={() => {
              void p.markSeen(p.moment!.names.map((n) => n.id));
              setView("matches");
              p.closeMoment();
            }}
          />
        )}
      </SkyPage>
    </NamesCtx.Provider>
  );
}

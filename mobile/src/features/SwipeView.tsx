import { useRef } from "react";
import { Pressable, View } from "react-native";
import { Dangle } from "~/components/Felt";
import { CrossIcon, HeartIcon, SlidersIcon, UndoIcon } from "~/components/icons";
import { Bone, Btn, Press, Serif, Txt } from "~/components/ui";
import { FELT, float, GUTTER, lift, R, useTheme } from "~/theme";
import { BlankCard, Deck, type Flick } from "./Deck";
import type { Pair } from "./usePair";

export default function SwipeView({ pair, filters, partnerFilters, mismatch, onFilters, onShowLikes }: { pair: Pair; filters: string; partnerFilters: string | null; mismatch: boolean; onFilters: () => void; onShowLikes: () => void }) {
  const t = useTheme();
  const flick = useRef<Flick>(null);
  const { deck, loadingDeck, failed, canUndo } = pair;
  const waiting = loadingDeck && !deck.length;
  const left = loadingDeck ? "" : `${pair.remaining.toLocaleString()} left`;
  const act = (d: number) => [{ width: d, height: d, borderRadius: d / 2, alignItems: "center" as const, justifyContent: "center" as const, backgroundColor: t.card }, float(t)];
  return (
    <View style={{ flex: 1, paddingHorizontal: GUTTER }}>
      <Pressable onPress={onFilters} accessibilityRole="button" accessibilityLabel={`Filters: ${filters}. ${partnerFilters ?? ""} ${left}`} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 48, paddingHorizontal: 18, paddingVertical: 6, marginTop: 2, marginBottom: 12, borderRadius: R.field, backgroundColor: t.puff, opacity: pressed ? 0.8 : 1 })}>
        <SlidersIcon size={18} color={t.skyMuted} />
        <View style={{ flex: 1, gap: 2 }}>
          {filters ? <Txt size={14} weight="500" numberOfLines={1}>{filters}</Txt> : <Bone w="55%" />}
          {partnerFilters !== null && (partnerFilters ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              {mismatch && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: FELT.lilac }} />}
              <Txt size={12.5} color={t.skyMuted} numberOfLines={1} style={{ flex: 1 }}>{partnerFilters}</Txt>
            </View>
          ) : <Bone w="70%" h={11} />)}
        </View>
        {left ? <Txt size={14} color={t.skyMuted}>{left}</Txt> : <Bone w={56} />}
      </Pressable>

      <View style={{ flex: 1 }}>
        {!waiting && !deck.length && (
          <View style={[{ flex: 1, borderRadius: R.card, backgroundColor: t.card, alignItems: "center", justifyContent: "center", padding: 28, overflow: "hidden" }, lift(t)]}>
            <Dangle piece="moon" />
            <Serif size={28} align="center" style={{ marginBottom: 8 }}>{failed ? "Couldn't load names" : "That's every name"}</Serif>
            <Txt size={15} color={t.muted} align="center" style={{ marginBottom: 20, maxWidth: 300 }}>
              {failed ? "Check your connection, then try again. Your swipes are safe." : "You've seen everything these filters allow. Widen them for more names, or reset your passes in Settings."}
            </Txt>
            <View style={{ gap: 10, minWidth: 200 }}>
              <Btn label={failed ? "Try again" : "Change filters"} onPress={failed ? pair.retry : onFilters} />
              {!failed && !!pair.likes.length && <Btn ghost label="See my likes" onPress={onShowLikes} />}
            </View>
          </View>
        )}
        <Deck names={deck} swipe flick={flick} onGone={(n, dir) => void pair.decide(n, dir > 0)} />
        {waiting && <BlankCard />}
      </View>

      <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 28, paddingTop: 14, paddingBottom: 10 }}>
        <Press to={0.86} style={act(66)} accessibilityLabel="Pass" disabled={!deck.length} onPress={() => flick.current?.fling(-1)}><CrossIcon size={28} color={t.ink} /></Press>
        <Press to={0.86} style={act(46)} accessibilityLabel="Undo" disabled={!canUndo} onPress={() => void pair.undo()}><UndoIcon size={21} color={t.muted} /></Press>
        <Press to={0.86} style={act(66)} accessibilityLabel="Like" disabled={!deck.length} onPress={() => flick.current?.fling(1)}><HeartIcon size={30} color={t.yes} /></Press>
      </View>
      {/* keeps its space once hidden, so the deck doesn't jump after the first swipe */}
      <Txt size={13} color={t.skyMuted} align="center" style={{ marginBottom: 20, opacity: !canUndo && deck.length ? 1 : 0 }}>Swipe right if you like it, left to pass</Txt>
    </View>
  );
}

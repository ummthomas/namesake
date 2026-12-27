import { useRef, useState, type ReactNode } from "react";
import { FlatList, Pressable, Share, View } from "react-native";
import Swipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import Animated, { ZoomIn } from "react-native-reanimated";
import { G, type NameCard } from "@/lib/types";
import { Dangle, type FeltPiece } from "~/components/Felt";
import { ShareIcon, UndoIcon } from "~/components/icons";
import { Bone, Btn, Chip, ChipRow, IconBtn, LargeTitle, Mini, Seg, Sep, Serif, TextBtn, Txt, starsText } from "~/components/ui";
import { thud } from "~/lib/haptics";
import { genderInk, GUTTER, R, useTheme } from "~/theme";
import { SpeakBtn, useNames, useRecommender } from "./Card";
import { BlankCard, Deck, type Flick } from "./Deck";
import { byRelevance, popLine } from "./popularity";
import { BigStars, RowStars, StarScale } from "./Stars";
import type { Pair, Ratings } from "./usePair";

export type View4 = "swipe" | "matches" | "rate" | "final";
type Props = { pair: Pair; go: (v: View4) => void };

function Sub({ n }: { n: NameCard }) {
  const t = useTheme();
  const { geos } = useNames();
  const r = useRecommender(n);
  const top = byRelevance(n.popularity ?? [], geos)[0];
  const facts = [n.origin, n.meaning && `“${n.meaning}”`].filter(Boolean).join(", ");
  return (
    <View style={{ marginTop: 3 }}>
      <Txt size={14} color={t.muted}>
        {!!n.pron && <Txt size={14} weight="500">/{n.pron}/ </Txt>}
        <Txt size={14} color={genderInk(t, n.gender)}>{G[n.gender].label}</Txt>
        {facts ? `, ${facts}` : ""}
      </Txt>
      {top && <Txt size={14} color={t.muted}>{popLine(top, geos)}</Txt>}
      {r && <Txt size={14} weight="500" color={t.recInk}>Personal recommendation. {r.text}.</Txt>}
    </View>
  );
}

function Empty({ piece, title, text, action }: { piece: FeltPiece; title: string; text: string; action?: [string, () => void] }) {
  const t = useTheme();
  return (
    <View style={{ minHeight: 300, marginTop: 12, padding: 28, borderRadius: R.card, backgroundColor: t.card, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
      <Dangle piece={piece} />
      <Serif size={28} align="center" style={{ marginBottom: 8 }}>{title}</Serif>
      <Txt size={15} color={t.muted} align="center" style={{ maxWidth: 300, marginBottom: action ? 20 : 0 }}>{text}</Txt>
      {action && <Btn label={action[0]} onPress={action[1]} style={{ minWidth: 200 }} />}
    </View>
  );
}

const Waiting = () => {
  const t = useTheme();
  return (
    <View accessibilityLabel="Loading" style={{ backgroundColor: t.card, borderRadius: R.group, marginTop: 12 }}>
      {[0, 1, 2, 3].map((i) => (
        <View key={i} style={{ padding: 16, gap: 8 }}>
          {i > 0 && <Sep />}
          <Bone w={`${38 + ((i * 17) % 30)}%`} h={22} r={8} />
          <Bone w="80%" />
        </View>
      ))}
    </View>
  );
};

const share = (title: string, message: string) => void Share.share({ title, message }).catch(() => {});
const ShareBtn = ({ onPress }: { onPress: () => void }) => {
  const t = useTheme();
  return <IconBtn label="Share list" onPress={onPress} style={{ marginRight: -10, marginBottom: -4 }}><ShareIcon size={22} color={t.ink} /></IconBtn>;
};

/** Rows in one rounded panel, however long the list. */
function Rows<T>({ items, id, row, head, foot, empty }: { items: T[]; id: (x: T) => string; row: (x: T, i: number) => ReactNode; head: ReactNode; foot?: ReactNode; empty: ReactNode }) {
  const t = useTheme();
  return (
    <FlatList
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: GUTTER, paddingBottom: 40 }}
      data={items}
      keyExtractor={id}
      ListHeaderComponent={<View style={{ marginBottom: items.length ? 12 : 0 }}>{head}</View>}
      ListEmptyComponent={<>{empty}</>}
      ListFooterComponent={<>{foot}</>}
      renderItem={({ item, index }) => (
        <View style={[{ backgroundColor: t.card, overflow: "hidden" }, index === 0 && { borderTopLeftRadius: R.group, borderTopRightRadius: R.group }, index === items.length - 1 && { borderBottomLeftRadius: R.group, borderBottomRightRadius: R.group }]}>
          {index > 0 && <Sep />}
          {row(item, index)}
        </View>
      )}
    />
  );
}
const Item = ({ children, top }: { children: ReactNode; top?: boolean }) => {
  const t = useTheme();
  return <View style={{ flexDirection: "row", alignItems: top ? "flex-start" : "center", gap: 12, paddingVertical: 12, paddingLeft: 16, paddingRight: 14, backgroundColor: t.card }}>{children}</View>;
};
const Tag = ({ label }: { label: string }) => {
  const t = useTheme();
  return <View style={{ backgroundColor: t.brandBg, borderRadius: R.pill, paddingHorizontal: 8, paddingVertical: 3 }}><Txt size={12} weight="600" color={t.link}>{label}</Txt></View>;
};

// ---------------------------------------------------------------- matches and my likes
export function MatchesView({ pair, go, hasPartner }: Props & { hasPartner: boolean }) {
  const t = useTheme();
  const { matches, likes, ratings, fresh, partnerName, loadingPair: loading } = pair;
  const [mode, setMode] = useState<"matches" | "likes">(hasPartner ? "matches" : "likes");
  const [g, setG] = useState<"all" | "f" | "m" | "u">("all");
  const base = mode === "matches" ? matches : likes;
  const kinds = (["all", "f", "m", "u"] as const).filter((k) => k === "all" || base.some((n) => n.gender === k));
  const kind = kinds.includes(g) ? g : "all";
  const items = loading ? [] : base.filter((n) => kind === "all" || n.gender === kind);
  const matched = new Set(matches.map((m) => m.id));
  const text = () => base.map((n) => `${n.name}${n.pron ? ` (/${n.pron}/)` : ""}, ${G[n.gender].label.toLowerCase()}${n.origin ? `, ${n.origin}` : ""}${n.meaning ? `: ${n.meaning}` : ""}`).join("\n");

  const row = (n: NameCard) => {
    const mine = ratings[n.id]?.me;
    const face = (
      <Item>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: genderInk(t, n.gender), alignSelf: "flex-start", marginTop: 10 }} />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <Serif size={23}>{n.name}</Serif>
            {mode === "likes" && matched.has(n.id) && <Tag label="Match" />}
            {mode === "matches" && !mine && fresh.includes(n.id) && <Tag label="New" />}
            {mode === "matches" && !!mine && <Mini n={mine} />}
          </View>
          <Sub n={n} />
        </View>
        <SpeakBtn n={n} small />
      </Item>
    );
    if (mode === "matches") return face;
    const remove = () => void pair.unlike(n);
    return (
      <Swipeable
        friction={1.4}
        rightThreshold={48}
        overshootRight={false}
        renderRightActions={() => (
          <Pressable onPress={remove} accessibilityRole="button" accessibilityLabel={`Remove ${n.name}`} style={{ width: 96, backgroundColor: t.danger, alignItems: "center", justifyContent: "center" }}>
            <Txt size={15} weight="600" color="#fff">Remove</Txt>
          </Pressable>
        )}
      >
        <View accessibilityActions={[{ name: "delete", label: `Remove ${n.name}` }]} onAccessibilityAction={(e) => e.nativeEvent.actionName === "delete" && remove()}>{face}</View>
      </Swipeable>
    );
  };

  return (
    <Rows
      key={mode}
      items={items}
      id={(n) => n.id}
      row={row}
      head={
        <>
          <LargeTitle title={mode === "matches" ? "Matches" : "My likes"} side={!!base.length && <ShareBtn onPress={() => share(mode === "matches" ? "Our matches" : "My likes", text())} />} />
          <Seg sky label="Matches or likes" value={mode} onPick={setMode} options={[{ value: "matches", label: "Matches", count: loading ? undefined : matches.length }, { value: "likes", label: "My likes", count: loading ? undefined : likes.length }]} />
          {!loading && base.length > 4 && <ChipRow>{kinds.map((k) => <Chip sky key={k} on={kind === k} label={k === "all" ? "All" : G[k].plural} onPress={() => setG(k)} />)}</ChipRow>}
        </>
      }
      empty={
        loading ? <Waiting />
        : mode === "likes" ? <Empty piece="heart" title="No likes yet" text="Swipe right on names you love and they'll land here." action={["Start swiping", () => go("swipe")]} />
        : hasPartner ? <Empty piece="heart" title="No matches yet" text={`When you and ${partnerName} both swipe right on a name, it lands here.`} action={["Keep swiping", () => go("swipe")]} />
        : <Empty piece="moon" title="Waiting for your partner" text="Matches appear once your partner accepts the invite and likes the same names. Your likes are saved in the meantime, and you can resend the invite from Settings." action={["Keep swiping", () => go("swipe")]} />
      }
      foot={
        mode === "likes" ? !!items.length && <Txt size={13} color={t.skyMuted} align="center" style={{ marginTop: 12 }}>Swipe a name left to remove it.</Txt>
        : matches.some((m) => !ratings[m.id]?.me) && <Btn label="Rate your matches" onPress={() => go("rate")} style={{ marginTop: 16 }} />
      }
    />
  );
}

// ---------------------------------------------------------------- rate
export function RateView({ pair, go }: Props) {
  const t = useTheme();
  const { matches, ratings, partnerName, loadingPair: loading } = pair;
  const [mode, setMode] = useState<"deck" | "all">("deck");
  const [skipped, setSkipped] = useState<string[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [front, setFront] = useState<string | null>(null);
  const [picked, setPicked] = useState(0);
  const flick = useRef<Flick>(null);

  const unrated = matches.filter((n) => !ratings[n.id]?.me);
  let q = unrated.filter((n) => !skipped.includes(n.id)).concat(unrated.filter((n) => skipped.includes(n.id)));
  if (front && q.some((n) => n.id === front)) q = [q.find((n) => n.id === front)!, ...q.filter((n) => n.id !== front)];
  const rated = matches.length - unrated.length;

  const rate = (k: number) => {
    if (picked) return;
    thud(k >= 4);
    setPicked(k);
    setTimeout(() => flick.current?.fling(k >= 4 ? 1 : k <= 2 ? -1 : 0), 420); // long enough to see the stars land
  };
  const gone = (n: NameCard) => {
    setHistory((h) => [...h, n.id]);
    setSkipped((s) => s.filter((x) => x !== n.id));
    setFront(null);
    void pair.rate(n, picked);
    setPicked(0);
  };
  const skip = () => {
    const id = q[0].id;
    setSkipped((s) => s.filter((x) => x !== id).concat(id));
    if (front === id) setFront(null);
  };
  const undo = () => {
    const id = history[history.length - 1];
    const n = matches.find((m) => m.id === id);
    setHistory((h) => h.slice(0, -1));
    if (!n) return;
    setFront(id);
    void pair.rate(n, null);
  };

  const head = (
    <>
      <LargeTitle title="Rate" side={!!matches.length && <Txt size={15} color={t.skyMuted} style={{ paddingBottom: 5 }}>{rated} of {matches.length} rated</Txt>} />
      {!!matches.length && <Seg sky label="How to rate" value={mode} onPick={setMode} options={[{ value: "deck", label: "Showdown", count: unrated.length || undefined }, { value: "all", label: "All ratings", count: rated }]} />}
    </>
  );
  if (mode === "all" && matches.length)
    return (
      <Rows
        items={[...matches].sort((a, b) => (ratings[b.id]?.me ?? 0) - (ratings[a.id]?.me ?? 0))}
        id={(n) => n.id}
        head={head}
        empty={null}
        row={(n) => (
          <Item top>
            <View style={{ flex: 1 }}>
              <Serif size={23}>{n.name}</Serif>
              <RowStars name={n.name} value={ratings[n.id]?.me} onPick={(k) => void pair.rate(n, k)} />
              <Txt size={14} color={t.muted}>{partnerName}: {ratings[n.id]?.partner ? <Mini n={ratings[n.id].partner} /> : "not rated yet"}</Txt>
            </View>
            <SpeakBtn n={n} small />
          </Item>
        )}
      />
    );
  return (
    <View style={{ flex: 1, paddingHorizontal: GUTTER }}>
      {head}
      <View style={{ flex: 1, marginTop: 12 }}>
        {loading ? <BlankCard />
        : !matches.length ? <Empty piece="star" title="Nothing to rate yet" text="Names you both swipe right on show up here for the showdown." action={["Start swiping", () => go("swipe")]} />
        : !q.length ? <Empty piece="bunny" title="Showdown done" text={`You've rated every match. Names you and ${partnerName} both rate highly make the shortlist.`} action={["See the shortlist", () => go("final")]} />
        : (
          <Deck
            names={q.slice(0, 2)}
            flick={flick}
            onGone={gone}
            over={
              !!picked && (
                <View style={{ position: "absolute", top: "38%", left: 0, right: 0, alignItems: "center", pointerEvents: "none" }}>
                  <Animated.View entering={ZoomIn.springify()} style={{ transform: [{ rotate: "-8deg" }], backgroundColor: t.card, borderWidth: 3, borderColor: t.gold, borderRadius: 18, paddingHorizontal: 18, paddingVertical: 4 }}>
                    <Txt size={40} color={t.gold} style={{ letterSpacing: 2 }}>{starsText(picked)}</Txt>
                  </Animated.View>
                </View>
              )
            }
          />
        )}
      </View>
      {!loading && !!q.length && (
        <View style={{ paddingBottom: 18 }}>
          <BigStars on="sky" value={picked} name={q[0].name} onPick={rate} />
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 4 }}>
            <TextBtn size={15} label="Undo" disabled={!history.length || !!picked} onPress={undo} icon={<UndoIcon size={17} color={history.length ? t.ink : t.faint} />} />
            <StarScale color={t.skyMuted} />
            <TextBtn size={15} label="Skip" disabled={q.length < 2 || !!picked} onPress={skip} />
          </View>
        </View>
      )}
    </View>
  );
}

// ---------------------------------------------------------------- shortlist
export const finalNames = (matches: NameCard[], ratings: Ratings, min: number) =>
  matches
    .map((n) => ({ n, me: ratings[n.id]?.me ?? 0, them: ratings[n.id]?.partner ?? 0 }))
    .filter((x) => x.me && x.them && (x.me + x.them) / 2 >= min)
    .sort((a, b) => b.me + b.them - (a.me + a.them) || Math.min(b.me, b.them) - Math.min(a.me, a.them));

export function FinalView({ pair, go }: Props) {
  const t = useTheme();
  const { matches, ratings, partnerName, loadingPair: loading } = pair;
  const min = pair.prefs.final_min;
  const items = loading ? [] : finalNames(matches, ratings, min);
  const waiting = matches.filter((n) => ratings[n.id]?.me && !ratings[n.id]?.partner).length;
  const mine = matches.filter((n) => !ratings[n.id]?.me).length;
  const text = () => items.map(({ n, me, them }, i) => `${i + 1}. ${n.name}: you ${starsText(me)}, ${partnerName} ${starsText(them)}${n.pron ? ` (/${n.pron}/)` : ""}${n.meaning ? `. ${n.meaning}` : ""}`).join("\n");
  return (
    <Rows
      items={items}
      id={(x) => x.n.id}
      head={
        <>
          <LargeTitle title="Shortlist" side={!!items.length && <ShareBtn onPress={() => share("Our shortlist", text())} />} />
          <Seg sky label="Which names make the shortlist" value={min} onPick={pair.setMin} options={[{ value: 5, label: "Both 5★" }, { value: 4, label: "Avg 4★+" }, { value: 3, label: "Avg 3★+" }]} />
        </>
      }
      empty={
        loading ? <Waiting /> : (
          <Empty
            piece="duck"
            title="Nothing here yet"
            text={matches.length ? `Matches you both rate ${min === 5 ? "5★" : `${min}★ or higher on average`} appear here.${mine ? ` You have ${mine} still to rate.` : ""}${waiting ? ` ${partnerName} hasn't rated ${waiting} yet.` : ""}` : "Match some names first, then rate them."}
            action={mine ? ["Rate names", () => go("rate")] : matches.length ? undefined : ["Start swiping", () => go("swipe")]}
          />
        )
      }
      row={({ n, me, them }, i) => (
        <Item>
          <Serif size={20} color={t.faint} align="center" style={{ width: 24, alignSelf: "flex-start", marginTop: 3 }}>{i + 1}</Serif>
          <View style={{ flex: 1 }}>
            <Serif size={23}>{n.name}</Serif>
            <Sub n={n} />
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14, marginTop: 6 }}>
              <Txt size={14} color={t.muted}>You <Mini n={me} /></Txt>
              <Txt size={14} color={t.muted}>{partnerName} <Mini n={them} /></Txt>
            </View>
          </View>
          <SpeakBtn n={n} small />
        </Item>
      )}
    />
  );
}

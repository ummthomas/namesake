import { createContext, useContext, useState } from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Polyline } from "react-native-svg";
import { G, firstName, type NameCard, type Person, type Popularity } from "@/lib/types";
import { SpeakerIcon } from "~/components/icons";
import { useToast } from "~/components/Toast";
import { Avatar, Bone, Press, Serif, Txt } from "~/components/ui";
import { speakName, stopSpeaking } from "~/lib/speech";
import { genderBg, genderInk, lift, R, useTheme } from "~/theme";
import { isCurrent, localPop, notCharted, popParts, type Geos } from "./popularity";

interface Ctx {
  geos: Geos;
  /** The charts for where the member is. */
  home?: string;
  meId: string;
  people: Record<string, Person>;
}
export const NamesCtx = createContext<Ctx>({ geos: {}, meId: "", people: {} });
export const useNames = () => useContext(NamesCtx);

// ---------------------------------------------------------------- speaker
let stopActive: (() => void) | null = null;
export function SpeakBtn({ n, small }: { n: NameCard; small?: boolean }) {
  const t = useTheme();
  const toast = useToast();
  const [playing, setPlaying] = useState(false);
  const d = small ? 36 : 44;
  return (
    <Press
      to={0.88}
      hitSlop={small ? 6 : 0}
      accessibilityLabel={`Hear ${n.name}`}
      onPress={() => {
        stopActive?.();
        if (playing) return stopSpeaking();
        const stop = () => setPlaying(false);
        stopActive = stop;
        setPlaying(true);
        void speakName(n, stop, toast);
      }}
      style={{ width: d, height: d, borderRadius: d / 2, alignItems: "center", justifyContent: "center", backgroundColor: playing ? t.link : small ? t.well : t.ink }}
    >
      <SpeakerIcon size={small ? 17 : 20} color={playing || !small ? t.card : t.ink} />
    </Press>
  );
}

// ---------------------------------------------------------------- popularity
function Sparkline({ trend, color }: { trend: [number, number][]; color: string }) {
  if (trend.length < 2) return null;
  const w = 64, h = 18;
  const years = trend.map((p) => p[0]);
  const x0 = Math.min(...years), x1 = Math.max(...years);
  // rank 1 at the top; log scale so #1 → #10 reads as clearly as #100 → #1000
  const r = trend.map((p) => Math.log10(Math.max(1, p[1])));
  const r0 = Math.min(...r), r1 = Math.max(...r, r0 + 0.3);
  const pts = trend.map((p, i) => `${((p[0] - x0) / Math.max(1, x1 - x0)) * (w - 2) + 1},${2 + ((r[i] - r0) / (r1 - r0)) * (h - 4)}`).join(" ");
  return (
    <Svg width={w} height={h}>
      <Polyline points={pts} fill="none" stroke={color} strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
}
function PopRows({ pop, color, max }: { pop: Popularity[]; color: string; max: number }) {
  const t = useTheme();
  const { geos, home } = useNames();
  const all = localPop(pop, geos, home);
  const shown = all.slice(0, max);
  const more = pop.length - shown.length;
  return (
    <View style={{ gap: 5 }}>
      {shown.map((p) => {
        const x = popParts(p, geos);
        return (
          <View key={p.geo} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Txt size={14}>{x.flag}</Txt>
            <View style={{ flex: 1 }}>
              <Txt size={14} weight="500">{x.rank ? <Txt size={14} weight="700">#{x.rank}</Txt> : "Not charting"} in {x.place}</Txt>
              <Txt size={13} color={t.muted}>{x.when}</Txt>
            </View>
            {p.trend && <Sparkline trend={p.trend} color={color} />}
          </View>
        );
      })}
      {!shown.length && <Txt size={14} color={t.muted}>{notCharted(geos, home)}</Txt>}
      {more > 0 && <Txt size={14} color={t.muted}>{shown.length ? "Also charted" : "Charted"} in {more} {home ? (more > 1 ? "other places" : "other place") : "more"}</Txt>}
    </View>
  );
}

// ---------------------------------------------------------------- recommendations
export function useRecommender(n: NameCard) {
  const { meId, people } = useNames();
  if (!n.rec) return null;
  const person = n.rec.by ? people[n.rec.by] : undefined;
  const mine = !!n.rec.by && n.rec.by === meId;
  return { person, mine, text: mine ? "Added by you" : person ? `Added by ${firstName(person.display_name)}` : "Added by your partner" };
}
function RecBanner({ n, lines }: { n: NameCard; lines: number }) {
  const t = useTheme();
  const r = useRecommender(n);
  if (!r) return null;
  return (
    <View style={{ flexDirection: "row", gap: 10, marginHorizontal: -22, marginTop: -20, marginBottom: 14, paddingHorizontal: 22, paddingTop: 20, paddingBottom: 12, backgroundColor: t.recBg }}>
      <Avatar name={r.person?.display_name} url={r.person?.avatar_url} partner={!r.mine} />
      <View style={{ flex: 1 }}>
        <Txt size={15} weight="700" color={t.recInk}>Personal recommendation</Txt>
        <Txt size={14} color={t.recInk}>{r.text}</Txt>
        {!!n.rec?.note && <Serif cut="Quote" size={16} color={t.recInk} numberOfLines={lines} style={{ marginTop: 5, lineHeight: 21 }}>“{n.rec.note}”</Serif>}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------- card
const Pill = ({ label, color }: { label: string; color?: string }) => {
  const t = useTheme();
  return (
    <View style={{ backgroundColor: t.card, borderRadius: R.pill, paddingHorizontal: 11, paddingVertical: 5 }}>
      <Txt size={13} weight="600" color={color}>{label}</Txt>
    </View>
  );
};

/** A name card, filling whatever it's put in. What it leaves out on short phones is already said elsewhere on it. */
export function CardFace({ n }: { n: NameCard }) {
  const t = useTheme();
  const { geos, home } = useNames();
  const [{ w, h }, setBox] = useState({ w: 340, h: 560 });
  const ink = genderInk(t, n.gender);
  const pop = n.popularity ?? [];
  // the deck's own popularity follows the filters, so until the full record is here it may just be missing their place
  const known = pop.length > 0 && (!n.popularityIs || !home || pop.some((p) => p.geo === home));
  const short = h < (n.rec ? 500 : 400);
  const size = Math.min(short ? 44 : 76, w * 0.19, (w - 44) / (n.name.length * 0.56));
  const row = (label: string, value: string) => (
    <View style={s.row}>
      <Txt size={13} color={t.muted} style={s.dt}>{label}</Txt>
      <Txt size={15} weight="500" style={{ flex: 1 }}>{value}</Txt>
    </View>
  );
  return (
    <View onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })} style={[StyleSheet.absoluteFill, { borderRadius: R.card, backgroundColor: t.card }, lift(t)]}>
      <View style={{ flex: 1, borderRadius: R.card, overflow: "hidden", paddingHorizontal: 22, paddingTop: 20, paddingBottom: 22 }}>
        <LinearGradient colors={[genderBg(t, n.gender), t.card]} style={{ position: "absolute", left: 0, right: 0, top: 0, height: "62%" }} />
        <Serif cut="Display" size={260} color={ink} accessible={false} maxFontSizeMultiplier={1} style={{ position: "absolute", right: -14, top: -62, opacity: 0.13 }}>{n.name[0]}</Serif>
        <View style={{ position: "absolute", left: 8, right: 8, top: 8, bottom: 8, borderWidth: 2, borderStyle: "dashed", borderColor: ink, borderRadius: R.card - 8, opacity: 0.4, zIndex: 2, pointerEvents: "none" }} />
        <RecBanner n={n} lines={short ? 1 : 3} />
        <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
          <Pill label={G[n.gender].label} color={ink} />
          {n.origin ? <Pill label={n.origin} /> : pop.some((p) => (!home || p.geo === home) && isCurrent(p, geos) && p.latest <= 100) && <Pill label="Top 100" />}
        </View>
        <View style={{ flexGrow: 1, justifyContent: "center", paddingVertical: short ? 6 : 12 }}>
          <Serif cut="Display" size={size} accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={1} style={{ marginBottom: short ? 6 : 12 }}>{n.name}</Serif>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            {!!n.pron && <Txt size={19} weight="500" style={{ letterSpacing: 0.3, flexShrink: 1 }}><Txt size={19} color={t.faint}>/ </Txt>{n.pron}<Txt size={19} color={t.faint}> /</Txt></Txt>}
            <SpeakBtn n={n} />
          </View>
        </View>
        <View style={{ borderTopWidth: StyleSheet.hairlineWidth, borderColor: t.sep, paddingTop: short ? 10 : 14, gap: short ? 5 : 8 }}>
          {!!n.meaning && row("Meaning", n.meaning)}
          {!short && !!n.origin && row("Origin", n.origin)}
          {!short && !!n.short_forms?.length && row("Shortens to", n.short_forms.join(", "))}
          <View style={s.row}>
            <Txt size={13} color={t.muted} style={s.dt}>Popular</Txt>
            <View style={{ flex: 1 }}>
              {known ? <PopRows pop={pop} color={ink} max={h < 500 ? 1 : h < 620 ? 2 : 3} />
              : n.popularityIs === "loading" ? <View style={{ gap: 6 }} accessibilityLabel="Loading popularity"><Bone w="65%" /><Bone w="50%" /></View>
              : <Txt size={14} color={t.muted}>{n.popularityIs === "failed" ? "Couldn't load this just now." : notCharted(geos)}</Txt>}
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}
const s = StyleSheet.create({ row: { flexDirection: "row", gap: 14 }, dt: { width: 76, paddingTop: 1 } });

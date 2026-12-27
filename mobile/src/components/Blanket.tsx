import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { Easing, FadeInLeft, FadeInRight, FadeOut, LinearTransition } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Line, Path } from "react-native-svg";
import { useTheme } from "~/theme";
import Clouds from "./Clouds";
import CotMobile, { spin } from "./CotMobile";
import { HeartIcon } from "./icons";
import { Serif, Txt } from "./ui";

/** The blanket's edge: scalloped trim, then a running stitch. For whatever comes up from the bottom of the screen. */
export function Scallops() {
  const t = useTheme();
  const [w, setW] = useState(0);
  const d = useMemo(() => {
    const n = Math.max(1, Math.round(w / 28)), r = w / n / 2;
    return `M0 15V14${`a${r} 13.5 0 0 1 ${r * 2} 0`.repeat(n)}V15z`;
  }, [w]);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ position: "absolute", left: 0, right: 0, top: -14, height: 24, pointerEvents: "none", zIndex: 2 }}>
      {!!w && (
        <Svg width={w} height={24}>
          <Path d={d} fill={t.card} />
          <Line x1={0} x2={w} y1={20} y2={20} stroke={t.thread} strokeWidth={2} strokeDasharray="6 4" />
        </Svg>
      )}
    </View>
  );
}

export const Brand = () => {
  const t = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44 }}>
      <HeartIcon size={20} color={t.brand} />
      <Serif size={24}>Namesake</Serif>
    </View>
  );
};

const BEADS = ["#FF9E73", "#FFD766", "#6CC79A", "#F58AA5", "#C3B1F2"];

/** The sky and its turning cot mobile. `steps` threads progress beads on the cord. */
export function Sky({ me = "", partner, names, steps, corner, small }: { me?: string; partner?: string | null; names?: string[]; steps?: { at: number; of: number }; corner?: ReactNode; small?: boolean }) {
  const t = useTheme();
  const { top } = useSafeAreaInsets();
  return (
    <View style={small ? { height: top + 150 } : { flex: 1, minHeight: top + 190 }}>
      <View style={[s.beads, { height: top + 68, backgroundColor: t.cord }]} accessible={!!steps} accessibilityRole={steps ? "progressbar" : undefined} accessibilityLabel={steps && `Step ${steps.at + 1} of ${steps.of}`}>
        {steps &&
          Array.from({ length: steps.of }, (_, i) => (
            <View key={i} style={[{ width: 12, height: 12, borderRadius: 6 }, i <= steps.at ? { backgroundColor: BEADS[i], transform: [{ scale: 1.15 }] } : { backgroundColor: t.sky, borderWidth: 2, borderColor: t.cord }]} />
          ))}
      </View>
      <View style={{ position: "absolute", top: top + 68, left: 0, right: 0, bottom: 0 }}>
        <CotMobile me={me} partner={partner} names={names} />
      </View>
      {corner && <View style={{ position: "absolute", top: top + 6, left: 12 }}>{corner}</View>}
    </View>
  );
}

const EASE = Easing.bezier(0.32, 0.72, 0, 1);

/** The sheet each screen sits on. When `screen` changes, the new one slides on, the sheet glides to its new height and the mobile goes round. */
export function Blanket({ screen, way = "fwd", children, style }: { screen: string; way?: "fwd" | "back"; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  const { bottom } = useSafeAreaInsets();
  const shown = useRef(screen);
  const first = shown.current === screen;
  useEffect(() => {
    if (shown.current === screen) return;
    shown.current = screen;
    spin(way === "fwd" ? 230 : -230);
  }, [screen, way]);
  const slide = (way === "fwd" ? FadeInRight : FadeInLeft).duration(460).easing(EASE.factory());
  return (
    <Animated.View layout={LinearTransition.duration(480).easing(EASE.factory())} style={[{ flexShrink: 1, backgroundColor: t.card, paddingBottom: bottom + 14 }, style]}>
      <Scallops />
      <Animated.View key={screen} entering={first ? undefined : slide} exiting={FadeOut.duration(120)} style={{ flexShrink: 1, paddingTop: 10 }}>
        {children}
      </Animated.View>
      {/* so nothing shows below while it glides */}
      <View style={{ position: "absolute", left: 0, right: 0, top: "100%", height: 500, backgroundColor: t.card }} />
    </Animated.View>
  );
}

/** One screen on the blanket: a scrolling body, with its actions pinned in thumb reach. */
export function Screen({ title, children, foot, center }: { title: string; children?: ReactNode; foot?: ReactNode; center?: boolean }) {
  return (
    <>
      <ScrollView keyboardShouldPersistTaps="handled" alwaysBounceVertical={false} style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 18, paddingBottom: 14 }}>
        <Serif size={34} cut="Display" accessibilityRole="header" align={center ? "center" : undefined} style={{ marginBottom: 8 }}>{title}</Serif>
        {children}
      </ScrollView>
      {foot && <View style={{ paddingHorizontal: 22, paddingTop: 4, gap: 4 }}>{foot}</View>}
    </>
  );
}
export const Para = ({ children }: { children: ReactNode }) => {
  const t = useTheme();
  return <Txt color={t.muted} style={{ marginBottom: 12 }}>{children}</Txt>;
};

/** The ground of every full-screen moment. */
export const SkyPage = ({ children }: { children: ReactNode }) => {
  const t = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: t.sky, overflow: "hidden" }}>
      <Clouds />
      {children}
    </View>
  );
};

/** A single-screen page in the onboarding look: sign-in and invites. */
export function Nursery({ me, partner, names, title, children, foot }: { me?: string; partner?: string | null; names?: string[]; title: string; children?: ReactNode; foot?: ReactNode }) {
  return (
    <SkyPage>
      <Sky me={me} partner={partner} names={names} corner={<Brand />} />
      <Blanket screen="only">
        <Screen title={title} foot={foot}>{children}</Screen>
      </Blanket>
    </SkyPage>
  );
}

const s = StyleSheet.create({ beads: { position: "absolute", top: 0, left: "50%", width: 2, marginLeft: -1, alignItems: "center", justifyContent: "flex-end", gap: 2, paddingBottom: 4 } });

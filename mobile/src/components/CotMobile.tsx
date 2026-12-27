import { useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { GestureDetector, usePanGesture, useSimultaneousGestures, useTapGesture } from "react-native-gesture-handler";
import Animated, { FadeIn, makeMutable, useAnimatedProps, useAnimatedStyle, useFrameCallback, useReducedMotion, type SharedValue } from "react-native-reanimated";
import Svg, { Line, Path } from "react-native-svg";
import { FELT, useTheme } from "~/theme";
import { Bunny, Cloud, Duck, Heart, Moon, NameTag, Star, useSway } from "./Felt";

/*
 * The website's cot mobile (lib/mobile-motion.ts), worked out on the UI thread so it never stutters. Each piece is
 * placed on a hoop seen from below. Lengths are in em. How it's moving is kept out here, so it carries on at the
 * same angle and speed when one screen replaces another.
 */
const RIM = 13, HOOP_Y = 4, EYE_Y = 22, DEPTH = 70, CRUISE = 13, FASTEST = 520;
const NEAREST = DEPTH / (DEPTH - RIM);
const angle = makeMutable(0);
const speed = makeMutable(CRUISE);
const push = makeMutable(0);
const held = makeMutable(false);

function project(degrees: number) {
  "worklet";
  const a = (degrees * Math.PI) / 180;
  const z = RIM * Math.cos(a);
  const k = DEPTH / (DEPTH - z);
  return { x: RIM * Math.sin(a) * k, y: EYE_Y + (HOOP_Y - EYE_Y) * k, z, k };
}
const HOOP = `M${Array.from({ length: 72 }, (_, i) => {
  const { x, y } = project(i * 5);
  return `${x.toFixed(2)} ${y.toFixed(2)}`;
}).join("L")}z`;

const clamp = (v: number) => {
  "worklet";
  return Math.max(-FASTEST, Math.min(FASTEST, v));
};
/** Send it round: it gathers speed, then settles back to its usual drift. */
export const spin = (by: number) => {
  "worklet";
  push.value = clamp(push.value + by);
};

const AnimatedLine = Animated.createAnimatedComponent(Line);
function Cord({ at, color }: { at: number; color: string }) {
  const p = useAnimatedProps(() => {
    const { x, y } = project(at + angle.value);
    return { x2: x, y2: y };
  });
  return <AnimatedLine x1={0} y1={0} animatedProps={p} stroke={color} strokeWidth={0.16} strokeLinecap="round" />;
}

interface Piece {
  is: string;
  len: number; // cord length
  tie: number; // how far down the shape the cord meets it
  art: ReactNode;
}
function Hang({ piece, i, em, count }: { piece: Piece; i: number; em: SharedValue<number>; count: number }) {
  const t = useTheme();
  const sway = useSway(3400 + (i % 3) * 500);
  const at = i * (360 / count) - 60;
  const place = useAnimatedStyle(() => {
    const { x, y, z, k } = project(at + angle.value);
    const lean = Math.min(Math.abs(speed.value - CRUISE) / 260, 1) * 10;
    return {
      zIndex: Math.round(z) + 20,
      transform: [{ translateX: x * em.value }, { translateY: y * em.value }, { rotate: `${(-lean * x) / RIM}deg` }, { scale: (k / NEAREST) * (em.value / 13) }],
    };
  });
  // drawn for an em of 13 and scaled from there
  const w = 25.8 * 13, len = piece.len * 1.228 * 13;
  return (
    <Animated.View style={[{ position: "absolute", left: 0, top: 0, width: 0, height: 0 }, place]}>
      <Animated.View style={[{ position: "absolute", left: -w / 2, width: w, paddingTop: len, transformOrigin: "50% 0" }, sway]}>
        <View style={{ position: "absolute", left: w / 2 - 1.3, top: 0, width: 2.6, height: len + piece.tie * 1.228 * 13, borderRadius: 2, backgroundColor: t.cord }} />
        <Animated.View key={piece.is} entering={FadeIn.duration(380)}>
          <Svg width={w} height={w / 2} viewBox="-40 0 160 80">{piece.art}</Svg>
        </Animated.View>
      </Animated.View>
      <View style={{ position: "absolute", left: -8, top: -8, width: 16, height: 16, borderRadius: 8, backgroundColor: t.woodlit, borderWidth: 3, borderColor: t.wood }} />
    </Animated.View>
  );
}

const initialOf = (name?: string | null) => (name ?? "").trim().charAt(0).toUpperCase();
const TAGS = [FELT.peach, FELT.mint, FELT.butter];

/** Felt pieces turning on a wooden hoop. You are the star; your partner is the cloud, an outline until they're chosen. Flick or tap to turn it. */
export default function CotMobile({ me, partner, names = [] }: { me: string; partner?: string | null; names?: string[] }) {
  const t = useTheme();
  const still = useReducedMotion();
  const [em] = useState(() => makeMutable(9));
  const [size, setSize] = useState(9);

  useFrameCallback(({ timeSincePreviousFrame }) => {
    if (still || held.value) return;
    const dt = Math.min((timeSincePreviousFrame ?? 0) / 1000, 0.05);
    push.value *= Math.exp(-dt / 0.8);
    speed.value += (CRUISE + push.value - speed.value) * (1 - Math.exp(-dt / 0.28));
    angle.value = (angle.value + speed.value * dt) % 360;
  });

  const pan = usePanGesture({
    minDistance: 4,
    enabled: !still,
    onActivate: () => {
      held.value = true;
      push.value = 0;
    },
    onUpdate: (e) => {
      angle.value += e.changeX * 0.45;
    },
    onDeactivate: (e) => {
      speed.value = clamp(e.velocityX * 0.45);
      push.value = speed.value;
    },
    onFinalize: () => {
      held.value = false;
    },
  });
  const tap = useTapGesture({ enabled: !still, onDeactivate: () => spin(200) });
  const gesture = useSimultaneousGestures(pan, tap);

  const mine = initialOf(me), theirs = initialOf(partner);
  const pieces: Piece[] = [
    { is: `star${mine}`, len: 10, tie: 1.5, art: <Star initial={mine} /> },
    { is: "heart", len: 5, tie: 3.4, art: <Heart /> },
    { is: `cloud${theirs}`, len: 19, tie: 2.2, art: <Cloud initial={theirs} /> },
    { is: "moon", len: 9, tie: 2, art: <Moon /> },
    { is: "duck", len: 15, tie: 2, art: <Duck /> },
    { is: "bunny", len: 7.5, tie: 4.2, art: <Bunny /> },
  ];
  names.slice(0, 3).forEach((name, i) => (pieces[i * 2] = { ...pieces[i * 2], is: name, tie: 2, art: <NameTag name={name} felt={TAGS[i]} /> }));

  return (
    <GestureDetector gesture={gesture}>
      <View
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={StyleSheet.absoluteFill}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          const next = Math.min(height * 0.0265, width * 0.024, 13);
          em.value = next;
          setSize(next);
        }}
      >
        <View style={{ position: "absolute", left: "50%", top: 0 }}>
          <Svg width={40 * size} height={10 * size} viewBox="-20 0 40 10" style={{ position: "absolute", left: -20 * size, top: 0, overflow: "visible" }}>
            {[0, 2, 4].map((i) => <Cord key={i} at={i * 60 - 60} color={t.cord} />)}
            <Path d={HOOP} fill="none" stroke={t.wood} strokeWidth={0.95} strokeLinejoin="round" />
            <Path d={HOOP} fill="none" stroke={t.woodlit} strokeWidth={0.28} strokeLinejoin="round" transform="translate(0 -0.16)" />
          </Svg>
          {pieces.map((p, i) => <Hang key={i} piece={p} i={i} em={em} count={pieces.length} />)}
        </View>
      </View>
    </GestureDetector>
  );
}

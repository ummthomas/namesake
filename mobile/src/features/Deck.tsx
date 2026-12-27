import { useEffect, useImperativeHandle, useRef, type ReactNode, type Ref } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, { Easing, FadeInDown, FadeOutUp, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSpring, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import Svg, { Rect } from "react-native-svg";
import type { NameCard } from "@/lib/types";
import { Dangle } from "~/components/Felt";
import { Serif } from "~/components/ui";
import { thud, tick } from "~/lib/haptics";
import { lift, R, useTheme } from "~/theme";
import { CardFace } from "./Card";

const THRESHOLD = 100;
export interface Flick {
  /** Sends the top card away: right is 1, left -1, up 0. */
  fling: (dir: -1 | 0 | 1) => void;
}

function Stamp({ yes }: { yes?: boolean }) {
  const t = useTheme();
  const c = yes ? t.yes : t.muted;
  return (
    <View style={{ borderWidth: 4, borderColor: c, borderRadius: 14, backgroundColor: t.card, paddingHorizontal: 14, paddingVertical: 4, transform: [{ rotate: yes ? "-12deg" : "12deg" }] }}>
      <Serif size={32} color={c}>{yes ? "Yes!" : "Nope"}</Serif>
    </View>
  );
}

function DeckCard({ n, i, swipe, onGone, flick, over }: { n: NameCard; i: number; swipe: boolean; onGone: (dir: -1 | 0 | 1) => void; flick?: Ref<Flick>; over?: ReactNode }) {
  const { width, height } = useWindowDimensions();
  const x = useSharedValue(0), y = useSharedValue(0), turn = useSharedValue(0);
  const depth = useSharedValue(i);
  const going = useSharedValue(false);
  const armed = useSharedValue(false);
  useEffect(() => void (depth.value = withTiming(i, { duration: 300, easing: Easing.bezier(0.32, 0.72, 0, 1) })), [i, depth]);

  const send = (dir: -1 | 0 | 1) => {
    "worklet";
    if (going.value) return;
    going.value = true;
    const leave = { duration: 300, easing: Easing.in(Easing.ease) };
    turn.value = withTiming(dir * 26, leave);
    y.value = withTiming(dir ? y.value - 30 : -height, leave);
    x.value = withTiming(dir * (width + 200), leave, () => scheduleOnRN(onGone, dir));
  };
  useImperativeHandle(flick, () => ({
    fling: (dir) => {
      if (going.value) return;
      if (dir) thud(dir > 0);
      send(dir);
    },
  }));

  const pan = usePanGesture({
    enabled: swipe && i === 0,
    minDistance: 6,
    onUpdate: (e) => {
      if (going.value) return;
      x.value = e.translationX;
      y.value = e.translationY * 0.35;
      turn.value = e.translationX / 18;
      // a tick when the card crosses the line, like a detent
      const past = Math.abs(e.translationX) > THRESHOLD;
      if (past !== armed.value) {
        armed.value = past;
        if (past) scheduleOnRN(tick);
      }
    },
    onDeactivate: (e) => {
      if (going.value) return;
      const flicked = Math.abs(e.velocityX) > 600 && Math.abs(e.translationX) > 40 && Math.sign(e.velocityX) === Math.sign(e.translationX);
      if (Math.abs(e.translationX) > THRESHOLD || flicked) {
        scheduleOnRN(thud, e.translationX > 0);
        send(e.translationX > 0 ? 1 : -1);
        return;
      }
      const back = { stiffness: 260, damping: 20 };
      x.value = withSpring(0, back);
      y.value = withSpring(0, back);
      turn.value = withSpring(0, back);
      armed.value = false;
    },
  });
  const place = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value + depth.value * 10 }, { rotate: `${turn.value}deg` }, { scale: 1 - depth.value * 0.04 }],
  }));
  const yes = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, x.value / THRESHOLD)) }));
  const no = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, -x.value / THRESHOLD)) }));
  return (
    <GestureDetector gesture={pan}>
      <Animated.View accessibilityElementsHidden={i > 0} importantForAccessibility={i > 0 ? "no-hide-descendants" : "auto"} style={[StyleSheet.absoluteFill, { zIndex: 10 - i }, place]}>
        <CardFace n={n} />
        {swipe && i === 0 && (
          <>
            <Animated.View style={[{ position: "absolute", top: 30, left: 20, pointerEvents: "none" }, yes]}><Stamp yes /></Animated.View>
            <Animated.View style={[{ position: "absolute", top: 30, right: 20, pointerEvents: "none" }, no]}><Stamp /></Animated.View>
          </>
        )}
        {i === 0 && over}
      </Animated.View>
    </GestureDetector>
  );
}

/** The top of a pile of names. The next card is already underneath. */
export function Deck({ names, swipe = false, onGone, flick, over }: { names: NameCard[]; swipe?: boolean; onGone: (n: NameCard, dir: -1 | 0 | 1) => void; flick: Ref<Flick>; over?: ReactNode }) {
  return names
    .slice(0, 3)
    .map((n, i) => <DeckCard key={n.id} n={n} i={i} swipe={swipe} flick={i === 0 ? flick : undefined} over={over} onGone={(dir) => onGone(n, dir)} />)
    .reverse();
}

const Hem = Animated.createAnimatedComponent(Rect);
/** A name on its way: a blank card having its hem sewn, with a felt duck hanging over it. */
export function BlankCard() {
  const t = useTheme();
  const still = useReducedMotion();
  const box = useRef({ w: 0, h: 0 });
  const w = useSharedValue(0), h = useSharedValue(0), thread = useSharedValue(0);
  useEffect(() => {
    if (!still) thread.value = withRepeat(withTiming(-12, { duration: 800, easing: Easing.linear }), -1);
  }, [still, thread]);
  const sew = useAnimatedProps(() => ({ width: Math.max(0, w.value - 20), height: Math.max(0, h.value - 20), strokeDashoffset: thread.value }));
  return (
    <Animated.View
      accessibilityLabel="Loading names"
      exiting={FadeOutUp.duration(260)}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        box.current = { w: width, h: height };
        w.value = width;
        h.value = height;
      }}
      style={[StyleSheet.absoluteFill, { zIndex: 11, backgroundColor: t.card, borderRadius: R.card, overflow: "hidden", alignItems: "center", justifyContent: "center" }, lift(t)]}
    >
      <Svg style={StyleSheet.absoluteFill}>
        <Hem animatedProps={sew} x={10} y={10} rx={R.card - 9} fill="none" stroke={t.thread} strokeWidth={2} strokeDasharray="7 5" strokeLinecap="round" />
      </Svg>
      <Animated.View entering={FadeInDown.duration(400)}><Dangle piece="duck" /></Animated.View>
    </Animated.View>
  );
}

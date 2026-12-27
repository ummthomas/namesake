import { useEffect } from "react";
import { View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import Svg, { Circle, Ellipse, G, Path, Rect, Text as SvgText } from "react-native-svg";
import { FELT, useTheme } from "~/theme";

// The brand's cut-out shapes, each drawn in an 80 by 80 box. The same art as the website's Felt.tsx.
const HEART = "M40 69s-25-15.3-31.7-31C3.7 27 10.7 14 23.3 14c7 0 12 3.7 16.7 9.7C44.7 17.7 49.7 14 56.7 14c12.6 0 19.6 13 15 24C65 53.7 40 69 40 69z";
const STAR = "M40 12 50.6 27.4 68.5 32.7 57.1 47.6 57.6 66.3 40 60 22.4 66.3 22.9 47.6 11.5 32.7 29.4 27.4z";
const CLOUD = "M22 60a15 15 0 0 1-1-30 20 20 0 0 1 38-3 16.5 16.5 0 0 1 1 33z";
const MOON = "M52 12a30 30 0 1 0 16 44A25 25 0 0 1 52 12z";

const thread = { fill: "none", stroke: "#fff", strokeWidth: 1.8, strokeDasharray: "4.5 4", strokeLinecap: "round", opacity: 0.85 } as const;
const Stitch = ({ d, k = 0.82, color = "#fff" }: { d: string; k?: number; color?: string }) => <Path {...thread} stroke={color} d={d} transform={`translate(40 41) scale(${k}) translate(-40 -41)`} />;
const Letter = ({ children, y = 52, size = 28 }: { children: string; y?: number; size?: number }) => (
  <SvgText x={40} y={y} textAnchor="middle" fontFamily="Fraunces-Title" fontSize={size} fill={FELT.onFelt}>{children}</SvgText>
);
const Eyes = ({ x, y, gap }: { x: number; y: number; gap: number }) => <Path fill="none" stroke={FELT.onFelt} strokeWidth={2} strokeLinecap="round" d={`M${x - gap - 3} ${y}q3 3.5 6 0M${x + gap - 3} ${y}q3 3.5 6 0`} />;

export const Star = ({ initial }: { initial: string }) => (
  <>
    <Path d={STAR} fill={FELT.peach} stroke={FELT.peach} strokeWidth={11} strokeLinejoin="round" />
    <Stitch d={STAR} k={0.98} />
    <Letter y={51}>{initial}</Letter>
  </>
);
/** Your partner, or the space kept for them. */
export const Cloud = ({ initial }: { initial: string }) => {
  const t = useTheme();
  return initial ? (
    <>
      <Path d={CLOUD} fill="#fff" />
      <Stitch d={CLOUD} color="#A9C4E4" />
      <Letter>{initial}</Letter>
    </>
  ) : (
    <Path d={CLOUD} fill={t.puff} fillOpacity={0.55} stroke={t.cord} strokeWidth={2} strokeDasharray="5 5" strokeLinecap="round" />
  );
};
export const Heart = () => <><Path d={HEART} fill={FELT.rose} /><Stitch d={HEART} /></>;
export const Moon = () => (
  <>
    <Path d={MOON} fill={FELT.lilac} stroke={FELT.lilac} strokeWidth={4} strokeLinejoin="round" />
    <Eyes x={27} y={42} gap={7} />
    <Circle cx={17} cy={49} r={3.5} fill={FELT.rose} opacity={0.7} />
    <Circle cx={36} cy={49} r={3.5} fill={FELT.rose} opacity={0.7} />
  </>
);
export const Duck = () => (
  <G transform="translate(-10 0)">
    <Ellipse cx={68} cy={31} rx={9} ry={4.5} fill="#F2893D" />
    <Path d="M8 40c6 5 12 5 20 3 6-2 11-4 13-9a16 16 0 1 1 25 5c5 17-6 31-26 31C20 70 8 58 8 40z" fill={FELT.butter} />
    <Path {...thread} d="M24 53c5 8 18 8 23-2" />
    <Path fill="none" stroke={FELT.onFelt} strokeWidth={2} strokeLinecap="round" d="M54 27q3 3.5 6 0" />
    <Circle cx={52} cy={34} r={3.5} fill="#F2893D" opacity={0.45} />
  </G>
);
export const Bunny = () => (
  <>
    <Ellipse cx={29} cy={21} rx={8} ry={19} transform="rotate(-9 29 21)" fill="#FFF6F2" />
    <Ellipse cx={51} cy={21} rx={8} ry={19} transform="rotate(9 51 21)" fill="#FFF6F2" />
    <Ellipse cx={40} cy={53} rx={25} ry={22} fill="#FFF6F2" />
    <Ellipse cx={29} cy={22} rx={3.5} ry={12} fill="#FBC3CF" transform="rotate(-9 29 22)" />
    <Ellipse cx={51} cy={22} rx={3.5} ry={12} fill="#FBC3CF" transform="rotate(9 51 22)" />
    <Eyes x={40} y={50} gap={10} />
    <Ellipse cx={40} cy={57} rx={3} ry={2.2} fill="#E8718E" />
    <Circle cx={23} cy={59} r={4} fill="#FBC3CF" />
    <Circle cx={57} cy={59} r={4} fill="#FBC3CF" />
  </>
);
/** A felt label with a whole name on it. */
export const NameTag = ({ name, felt }: { name: string; felt: string }) => {
  const w = name.length * 12 + 28;
  return (
    <>
      <Rect x={40 - w / 2} y={12} width={w} height={46} rx={20} fill={felt} />
      <Rect {...thread} x={45 - w / 2} y={17} width={w - 10} height={36} rx={15} />
      <Letter y={43} size={25}>{name}</Letter>
    </>
  );
};

const PIECES = { star: <Star initial="" />, heart: <Heart />, moon: <Moon />, duck: <Duck />, bunny: <Bunny /> };
export type FeltPiece = keyof typeof PIECES;

/** Swings gently from its top edge. */
export function useSway(ms = 3600) {
  const still = useReducedMotion();
  const v = useSharedValue(still ? 0 : -2.5);
  useEffect(() => {
    if (!still) v.value = withRepeat(withTiming(2.5, { duration: ms, easing: Easing.inOut(Easing.ease) }), -1, true);
  }, [still, ms, v]);
  return useAnimatedStyle(() => ({ transform: [{ rotate: `${v.value}deg` }] }));
}

/** One piece swaying on its cord. Decorative: goes at the top of an empty state. */
export function Dangle({ piece }: { piece: FeltPiece }) {
  const t = useTheme();
  const sway = useSway();
  return (
    <Animated.View accessible={false} style={[{ width: 84, height: 128, marginTop: -28, marginBottom: 14, transformOrigin: "50% -90px" }, sway]}>
      <View style={{ position: "absolute", left: 41, bottom: 66, width: 2, height: 900, backgroundColor: t.cord }} />
      <Svg width={84} height={84} viewBox="0 0 80 80" style={{ marginTop: 44 }}>{PIECES[piece]}</Svg>
    </Animated.View>
  );
}

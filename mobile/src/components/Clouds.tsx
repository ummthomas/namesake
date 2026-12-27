import { useEffect } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { Easing, makeMutable, useAnimatedStyle, useReducedMotion, withRepeat, withTiming } from "react-native-reanimated";
import { useTheme } from "~/theme";

// One clock for every sky, so the clouds carry on from screen to screen.
const HOUR = 3600;
const seconds = makeMutable(0);
let started = false;

const CLOUDS = [
  { top: 0.12, scale: 1, lap: 60, from: 14, still: 0.08 },
  { top: 0.28, scale: 0.7, lap: 78, from: 58, still: 0.68 },
  { top: 0.42, scale: 1.2, lap: 90, from: 38, still: 0.24 },
];
const STARS = [
  { top: 0.12, left: 0.12, beat: 3.2 },
  { top: 0.28, left: 0.05, beat: 4.4 },
  { top: 0.42, left: 0.2, beat: 5.2 },
];

function Cloud({ c, still }: { c: (typeof CLOUDS)[number]; still: boolean }) {
  const t = useTheme();
  const { width, height } = useWindowDimensions();
  const drift = useAnimatedStyle(() => {
    const lap = ((seconds.value + c.from) % c.lap) / c.lap;
    return { transform: [{ translateX: still ? c.still * width : -180 + lap * (width + 360) }, { scale: c.scale }] };
  });
  return (
    <Animated.View style={[{ position: "absolute", top: height * c.top, width: 120, height: 36, borderRadius: 18, backgroundColor: t.puff }, drift]}>
      <View style={{ position: "absolute", left: 26, bottom: 8, width: 56, height: 56, borderRadius: 28, backgroundColor: t.puff }} />
    </Animated.View>
  );
}
function StarCluster({ c, still }: { c: (typeof STARS)[number]; still: boolean }) {
  const { width, height } = useWindowDimensions();
  const twinkle = useAnimatedStyle(() => ({ opacity: still ? 0.6 : 0.6 + 0.35 * Math.sin((seconds.value / c.beat) * Math.PI) }));
  return (
    <Animated.View style={[{ position: "absolute", top: height * c.top, left: width * c.left }, twinkle]}>
      {[[0, 0, 5], [90, 46, 3], [210, -22, 3], [268, 60, 5]].map(([x, y, d]) => (
        <View key={x} style={{ position: "absolute", left: x, top: y, width: d, height: d, borderRadius: d, backgroundColor: "#FFE9A8" }} />
      ))}
    </Animated.View>
  );
}

/** Clouds by day, stars by night. Decorative. */
export default function Clouds() {
  const t = useTheme();
  const still = useReducedMotion();
  useEffect(() => {
    if (started || still) return;
    started = true;
    seconds.value = withRepeat(withTiming(HOUR, { duration: HOUR * 1000, easing: Easing.linear }), -1);
  }, [still]);
  return (
    <View style={[StyleSheet.absoluteFill, { overflow: "hidden", pointerEvents: "none" }]}>
      {t.dark ? STARS.map((c) => <StarCluster key={c.top} c={c} still={still} />) : CLOUDS.map((c) => <Cloud key={c.top} c={c} still={still} />)}
    </View>
  );
}

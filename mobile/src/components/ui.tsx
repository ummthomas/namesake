import { useEffect, useRef, useState, type ReactNode } from "react";
import { ActionSheetIOS, Alert, Animated as RNAnimated, Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type PressableProps, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { useTheme, FELT, R, type Theme } from "~/theme";
import { tick } from "~/lib/haptics";

const ROUNDED = Platform.select({ ios: "ui-rounded", web: "ui-rounded, -apple-system, system-ui, sans-serif" });

// ---------------------------------------------------------------- type
type TxtProps = TextProps & { size?: number; weight?: TextStyle["fontWeight"]; color?: string; align?: TextStyle["textAlign"] };
/** The phone's rounded face, for everything that isn't a name or a title. */
export function Txt({ size = 17, weight = "400", color, align, style, ...p }: TxtProps) {
  const t = useTheme();
  return <Text maxFontSizeMultiplier={1.35} {...p} style={[{ fontFamily: ROUNDED, fontSize: size, lineHeight: size * 1.35, fontWeight: weight, color: color ?? t.ink, textAlign: align }, style]} />;
}
/** Fraunces, soft. Display is cut for large sizes. */
export function Serif({ size = 23, cut = "Title", color, align, style, ...p }: Omit<TxtProps, "weight"> & { cut?: "Display" | "Title" | "Quote" }) {
  const t = useTheme();
  return <Text maxFontSizeMultiplier={1.2} {...p} style={[{ fontFamily: `Fraunces-${cut}`, fontSize: size, lineHeight: size * 1.14, letterSpacing: size * (cut === "Display" ? -0.022 : -0.005), color: color ?? t.ink, textAlign: align }, style]} />;
}
export const Tip = ({ children, style, color }: { children: ReactNode; style?: StyleProp<TextStyle>; color?: string }) => {
  const t = useTheme();
  return <Txt size={13} color={color ?? t.muted} style={[{ marginTop: 8 }, style]}>{children}</Txt>;
};
export const Err = ({ children }: { children?: ReactNode }) => {
  const t = useTheme();
  return children ? <Txt size={15} color={t.danger} accessibilityRole="alert" style={{ marginTop: 10 }}>{children}</Txt> : null;
};

// ---------------------------------------------------------------- things you press
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
/** Gives under the finger and springs back. */
export function Press({ to = 0.95, style, disabled, dim = 0.4, children, ...p }: Omit<PressableProps, "style" | "children"> & { to?: number; dim?: number; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  const s = useSharedValue(1);
  const give = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      {...p}
      disabled={disabled}
      onPressIn={() => void (s.value = withSpring(to, { stiffness: 500, damping: 30 }))}
      onPressOut={() => void (s.value = withSpring(1, { stiffness: 420, damping: 14 }))}
      style={[style, disabled && { opacity: dim }, give]}
    >
      {children}
    </AnimatedPressable>
  );
}

export function Btn({ label, onPress, ghost, disabled, style }: { label: string; onPress: () => void; ghost?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <Press onPress={onPress} disabled={disabled} style={[s.btn, { backgroundColor: ghost ? t.well : t.primary }, style]}>
      <Txt weight="600" color={ghost ? t.ink : t.onPrimary} align="center">{label}</Txt>
    </Press>
  );
}
export function TextBtn({ label, onPress, muted, size = 16, disabled, icon, a11y }: { label: string; onPress: () => void; muted?: boolean; size?: number; disabled?: boolean; icon?: ReactNode; a11y?: string }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} disabled={disabled} hitSlop={6} accessibilityRole="button" accessibilityLabel={a11y ?? label} style={({ pressed }) => [s.textbtn, { opacity: pressed ? 0.5 : 1 }]}>
      {icon}
      <Txt size={size} weight="600" color={disabled ? t.faint : muted ? t.muted : t.ink}>{label}</Txt>
    </Pressable>
  );
}
export function IconBtn({ label, onPress, children, style }: { label: string; onPress: () => void; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [s.iconbtn, pressed && { backgroundColor: t.tap }, style]}>
      {children}
    </Pressable>
  );
}

export interface Option<T> {
  value: T;
  label: string;
  count?: number;
}
/** One choice of a few, side by side. `sky` when it sits straight on the sky. */
export function Seg<T extends string | number | boolean | null>({ label, options, value, onPick, sky }: { label: string; options: readonly Option<T>[]; value: T; onPick: (v: T) => void; sky?: boolean }) {
  const t = useTheme();
  return (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={[s.seg, { backgroundColor: sky ? t.skyWell : t.well }]}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.label}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => {
              if (!on) tick();
              onPick(o.value);
            }}
            style={[s.segbtn, on && { backgroundColor: sky ? t.card : t.seg, boxShadow: "0 1px 3px rgba(0,0,0,.12)" }]}
          >
            <Txt size={14} weight={on ? "600" : "500"} numberOfLines={1}>
              {o.label}
              {o.count !== undefined && <Txt size={14} weight="500" color={on || !sky ? t.muted : t.skyMuted}>{`  ${o.count}`}</Txt>}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}
export function Chip({ label, small, on, onPress, sky }: { label: string; small?: string; on: boolean; onPress: () => void; sky?: boolean }) {
  const t = useTheme();
  return (
    <Pressable onPress={() => (tick(), onPress())} accessibilityRole="button" accessibilityState={{ selected: on }} style={[s.chip, { backgroundColor: on ? t.ink : sky ? t.puff : t.well }]}>
      <Txt size={15} weight="500" color={on ? t.card : t.ink}>{label}</Txt>
      {small && <Txt size={12} color={on ? t.faint : t.muted}>{small}</Txt>}
    </Pressable>
  );
}

export function Field({ style, ...p }: TextInputProps) {
  const t = useTheme();
  const [on, setOn] = useState(false);
  return (
    <TextInput
      placeholderTextColor={t.muted}
      selectionColor={t.link}
      {...p}
      onFocus={(e) => (setOn(true), p.onFocus?.(e))}
      onBlur={(e) => (setOn(false), p.onBlur?.(e))}
      style={[s.field, { fontFamily: ROUNDED, backgroundColor: t.well, color: t.ink, borderColor: on ? t.link : "transparent" }, p.multiline && { minHeight: 84, paddingTop: 14 }, style]}
    />
  );
}

// ---------------------------------------------------------------- people
/** You are peach, your partner is lilac. */
export function Avatar({ name, url, size = 30, ghost, partner, ring }: { name?: string | null; url?: string | null; size?: number; ghost?: boolean; partner?: boolean; ring?: string }) {
  const t = useTheme();
  const initial = (name ?? "?").trim().charAt(0).toUpperCase() || "?";
  return (
    <View
      accessible={false}
      style={[{ width: size, height: size, borderRadius: size / 2, overflow: "hidden", alignItems: "center", justifyContent: "center", backgroundColor: ghost ? t.puff : partner ? FELT.lilac : FELT.peach }, ghost ? { borderWidth: 2, borderStyle: "dashed", borderColor: t.cord } : ring ? { borderWidth: 2, borderColor: ring } : null]}
    >
      {url && !ghost ? <Image source={{ uri: url }} style={StyleSheet.absoluteFill} /> : <Txt size={size * 0.42} weight="700" color={ghost ? t.skyMuted : FELT.onFelt} maxFontSizeMultiplier={1}>{ghost ? "+" : initial}</Txt>}
    </View>
  );
}

// ---------------------------------------------------------------- waiting
export function Bone({ w = "100%", h = 14, r = 7, style }: { w?: ViewStyle["width"]; h?: number; r?: number; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  const o = useRef(new RNAnimated.Value(1)).current;
  useEffect(() => {
    const a = RNAnimated.loop(RNAnimated.sequence([RNAnimated.timing(o, { toValue: 0.45, duration: 1100, useNativeDriver: true }), RNAnimated.timing(o, { toValue: 1, duration: 1100, useNativeDriver: true })]));
    a.start();
    return () => a.stop();
  }, [o]);
  return <RNAnimated.View style={[{ width: w, height: h, borderRadius: r, backgroundColor: t.well, opacity: o }, style]} />;
}

// ---------------------------------------------------------------- lists
/** A thin line above every row but the first. */
export const Sep = ({ inset = 16 }: { inset?: number }) => {
  const t = useTheme();
  return <View style={{ position: "absolute", top: 0, left: inset, right: 0, height: StyleSheet.hairlineWidth, backgroundColor: t.sep, zIndex: 1 }} />;
};
export const Group = ({ children, on, style }: { children: ReactNode; on?: "sheet"; style?: StyleProp<ViewStyle> }) => {
  const t = useTheme();
  return <View style={[{ backgroundColor: on ? t.muslin : t.card, borderRadius: R.group, overflow: "hidden" }, style]}>{children}</View>;
};

export function LargeTitle({ title, side }: { title: string; side?: ReactNode }) {
  return (
    <View style={s.largetitle}>
      <Serif size={36} cut="Display" accessibilityRole="header">{title}</Serif>
      {side}
    </View>
  );
}
export const ChipRow = ({ children }: { children: ReactNode }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, marginTop: 10, flexGrow: 0 }} contentContainerStyle={{ gap: 6, paddingHorizontal: 16 }}>
    {children}
  </ScrollView>
);

/** Asks before anything that loses something, the way the phone does. */
export function confirm({ title, message, label, run }: { title: string; message: string; label: string; run: () => void }) {
  if (Platform.OS === "ios") ActionSheetIOS.showActionSheetWithOptions({ title, message, options: [label, "Cancel"], destructiveButtonIndex: 0, cancelButtonIndex: 1 }, (i) => i === 0 && run());
  else if (Platform.OS === "web") {
    if (window.confirm(`${title}\n\n${message}`)) run();
  } else Alert.alert(title, message, [{ text: "Cancel", style: "cancel" }, { text: label, style: "destructive", onPress: run }]);
}

export const starsText = (n = 0) => "★".repeat(n);
export const Mini = ({ n }: { n?: number }) => {
  const t = useTheme();
  return <Txt size={14} color={t.gold} style={{ letterSpacing: 1 }} accessibilityLabel={`${n ?? 0} stars`}>{starsText(n)}</Txt>;
};
export type { Theme };

const s = StyleSheet.create({
  btn: { minHeight: 54, paddingHorizontal: 22, borderRadius: R.pill, alignItems: "center", justifyContent: "center" },
  textbtn: { minHeight: 44, paddingHorizontal: 4, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4 },
  iconbtn: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  seg: { flexDirection: "row", borderRadius: R.pill, padding: 3, gap: 2 },
  segbtn: { flex: 1, minHeight: 36, borderRadius: R.pill, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  chip: { minHeight: 40, paddingHorizontal: 14, borderRadius: R.pill, flexDirection: "row", alignItems: "center", gap: 6 },
  field: { minHeight: 52, paddingHorizontal: 18, paddingVertical: 12, borderRadius: R.field, fontSize: 17, borderWidth: 2 },
  largetitle: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", minHeight: 44, paddingTop: 4, paddingBottom: 12, gap: 8 },
});

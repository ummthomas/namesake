import { Pressable, View } from "react-native";
import { Press, Txt } from "~/components/ui";
import { tick } from "~/lib/haptics";
import { float, useTheme } from "~/theme";

const FIVE = [1, 2, 3, 4, 5];
const label = (k: number) => `${k} star${k > 1 ? "s" : ""}`;

/** The five big stars you rate a name with. `value` is the rating just given, and holds them still while it shows. */
export function BigStars({ value, name, onPick, on }: { value: number; name: string; onPick: (stars: number) => void; on: "sky" | "blanket" }) {
  const t = useTheme();
  return (
    <View accessibilityLabel={`Your rating for ${name}`} style={{ flexDirection: "row", justifyContent: "space-between", gap: 6, paddingTop: 14, paddingHorizontal: 4, width: "100%", maxWidth: 360, alignSelf: "center" }}>
      {FIVE.map((k) => (
        <Press key={k} to={0.85} dim={1} disabled={!!value} accessibilityLabel={label(k)} onPress={() => onPick(k)} style={[{ width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center", backgroundColor: on === "sky" ? t.card : t.well }, on === "sky" && float(t)]}>
          <Txt size={30} color={k <= value ? t.gold : t.faint} maxFontSizeMultiplier={1}>★</Txt>
        </Press>
      ))}
    </View>
  );
}
/** What the ends of the stars mean. */
export function StarScale({ color }: { color?: string }) {
  const t = useTheme();
  return (
    <View accessible={false} style={{ flexDirection: "row", gap: 6, alignItems: "center" }}>
      <Txt size={13} color={color ?? t.muted}>Not keen</Txt>
      <View style={{ width: 28, height: 1.5, backgroundColor: t.cord }} />
      <Txt size={13} color={color ?? t.muted}>Love it</Txt>
    </View>
  );
}
/** Small stars in a row, for changing a rating in the list. */
export function RowStars({ value = 0, name, onPick }: { value?: number; name: string; onPick: (stars: number | null) => void }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: "row", marginLeft: -6 }}>
      {FIVE.map((k) => (
        <Pressable key={k} accessibilityRole="button" accessibilityLabel={`${label(k)} for ${name}`} accessibilityState={{ selected: k <= value }} onPress={() => (tick(), onPick(k === value ? null : k))} style={{ width: 40, height: 44, alignItems: "center", justifyContent: "center" }}>
          <Txt size={26} color={k <= value ? t.gold : t.faint} maxFontSizeMultiplier={1}>★</Txt>
        </Pressable>
      ))}
    </View>
  );
}

import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { pairLabel, type PairView } from "@/lib/types";
import { CheckIcon, GearIcon, PlusIcon } from "~/components/icons";
import Sheet from "~/components/Sheet";
import { Avatar, Group, Sep, Txt } from "~/components/ui";
import { useTheme } from "~/theme";

export function PairAvatars({ me, pair, ring }: { me: { name: string; avatar: string | null }; pair: PairView; ring: string }) {
  return (
    <View style={{ flexDirection: "row" }}>
      <Avatar ring={ring} name={me.name} url={me.avatar} />
      <View style={{ marginLeft: -10 }}>{pair.partner ? <Avatar partner ring={ring} name={pair.partner.display_name} url={pair.partner.avatar_url} /> : <Avatar ghost />}</View>
    </View>
  );
}

export default function PairSheet({ open, me, pairs, active, onClose, onSwitch }: { open: boolean; me: { name: string; avatar: string | null }; pairs: PairView[]; active: PairView; onClose: () => void; onSwitch: (id: string) => void }) {
  const t = useTheme();
  const leave = (href: "/settings" | "/onboarding?new=1") => {
    onClose();
    router.push(href);
  };
  const row = { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingHorizontal: 16, paddingVertical: 8 } as const;
  const ico = { width: 30, height: 30, borderRadius: 15, backgroundColor: t.well, alignItems: "center", justifyContent: "center" } as const;
  return (
    <Sheet open={open} onClose={onClose} title="Your pairs">
      <Group on="sheet">
        {pairs.map((p, i) => (
          <Pressable key={p.id} accessibilityRole="button" accessibilityState={{ selected: p.id === active.id }} style={({ pressed }) => [row, pressed && { backgroundColor: t.tap }]} onPress={() => (onClose(), p.id !== active.id && onSwitch(p.id))}>
            {i > 0 && <Sep />}
            <PairAvatars me={me} pair={p} ring={t.muslin} />
            <View style={{ flex: 1 }}>
              <Txt>{pairLabel(p)}</Txt>
              {!p.partner && <Txt size={13} color={t.muted}>{p.invite ? "Invite sent" : "No partner yet"}</Txt>}
            </View>
            {p.id === active.id && <CheckIcon size={20} color={t.link} />}
          </Pressable>
        ))}
      </Group>
      <Group on="sheet" style={{ marginTop: 14 }}>
        <Pressable accessibilityRole="button" style={({ pressed }) => [row, pressed && { backgroundColor: t.tap }]} onPress={() => leave("/onboarding?new=1")}>
          <View style={ico}><PlusIcon size={18} color={t.ink} /></View>
          <Txt>Start a new pair</Txt>
        </Pressable>
        <Pressable accessibilityRole="button" style={({ pressed }) => [row, pressed && { backgroundColor: t.tap }]} onPress={() => leave("/settings")}>
          <Sep />
          <View style={ico}><GearIcon size={18} color={t.ink} /></View>
          <Txt>Settings</Txt>
        </Pressable>
      </Group>
    </Sheet>
  );
}

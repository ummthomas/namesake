import { useState } from "react";
import { Share, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import * as Linking from "expo-linking";
import { firstName } from "@/lib/types";
import { useToast } from "~/components/Toast";
import { Btn, Txt } from "~/components/ui";
import { SITE } from "~/lib/supabase";
import { R, useTheme } from "~/theme";

/** The invite link, with Share, Copy and Email. Nothing is sent until the person chooses to. */
export default function InviteShare({ token, inviteeName, inviteeEmail, myName }: { token: string; inviteeName?: string | null; inviteeEmail?: string | null; myName: string }) {
  const t = useTheme();
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const url = `${SITE}/invite/${token}`;
  const text = `${inviteeName ? `Hi ${firstName(inviteeName)}! ` : ""}I've started picking baby names on Namesake. Join me and we'll see which names we both love:`;
  const subject = myName.trim() ? `${firstName(myName)} invited you on Namesake` : "Join me on Namesake";
  return (
    <View style={{ gap: 10 }}>
      <View style={{ backgroundColor: t.well, borderRadius: R.field, paddingHorizontal: 18, paddingVertical: 12 }}><Txt size={14} color={t.muted} selectable>{url}</Txt></View>
      <Btn label="Share invite" onPress={() => void Share.share({ message: `${text} ${url}` }, { subject }).catch(() => {})} />
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Btn ghost style={{ flex: 1 }} label={copied ? "Copied" : "Copy link"} onPress={async () => {
          await Clipboard.setStringAsync(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        }} />
        <Btn ghost style={{ flex: 1 }} label="Email" onPress={() => Linking.openURL(`mailto:${encodeURIComponent(inviteeEmail ?? "")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`${text}\n\n${url}`)}`).catch(() => toast("There's no email app set up on this phone"))} />
      </View>
    </View>
  );
}

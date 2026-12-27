import { useEffect, useState, type ReactNode } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { router } from "expo-router";
import { openBrowserAsync } from "expo-web-browser";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { firstName, pairLabel, type PairView } from "@/lib/types";
import { SkyPage } from "~/components/Blanket";
import { CheckIcon, ChevronLeft, ChevronRight } from "~/components/icons";
import Sheet from "~/components/Sheet";
import { useToast } from "~/components/Toast";
import { Avatar, confirm, Group, Sep, Serif, TextBtn, Txt } from "~/components/ui";
import InviteShare from "~/features/InviteShare";
import { PairAvatars } from "~/features/PairSwitcher";
import type { Me, Stats } from "~/lib/backend";
import { useSession } from "~/lib/session";
import { englishVoices, missingAccents, setVoicePref, speakName, type Voice } from "~/lib/speech";
import { SITE } from "~/lib/supabase";
import { useTheme } from "~/theme";

const SAMPLES = [
  { name: "Edith", origin: "English", pron: "EE-dith", say: null, curated: true, geos: [] },
  { name: "Saoirse", origin: "Irish", pron: "SEER-sha", say: null, curated: true, geos: [] },
  { name: "Hamish", origin: "Scottish", pron: "HAY-mish", say: null, curated: true, geos: [] },
  { name: "Rhys", origin: "Welsh", pron: "REESS", say: "reese", curated: true, geos: [] },
];
const count = (n: number, what: string) => `${n} ${what}${n === 1 ? "" : "s"}`;

function Cell({ label, onPress, danger, action, first, children }: { label?: string; onPress?: () => void; danger?: boolean; action?: boolean; first?: boolean; children?: ReactNode }) {
  const t = useTheme();
  return (
    <Pressable disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? "button" : undefined} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 50, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: pressed ? t.tap : "transparent" })}>
      {!first && <Sep />}
      {label && <Txt weight={action ? "600" : "400"} color={danger ? t.danger : t.ink}>{label}</Txt>}
      {children}
    </Pressable>
  );
}
function Head({ children, action }: { children: string; action?: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 22, marginBottom: 4, marginHorizontal: 16, minHeight: 32 }}>
      <Txt size={14} weight="600" color={t.skyMuted} accessibilityRole="header">{children}</Txt>
      {action}
    </View>
  );
}
function Inline({ label, value, placeholder, max, onSave }: { label: string; value: string; placeholder?: string; max: number; onSave: (v: string) => void }) {
  const t = useTheme();
  const [v, setV] = useState(value);
  return (
    <Cell label={label}>
      <TextInput accessibilityLabel={label} value={v} placeholder={placeholder} placeholderTextColor={t.muted} maxLength={max} returnKeyType="done" onChangeText={setV} onEndEditing={() => v.trim() !== value && onSave(v.trim())} style={{ flex: 1, minWidth: 0, fontSize: 17, textAlign: "right", color: t.muted, paddingVertical: 4 }} />
    </Cell>
  );
}

function PairSection({ me, pair, stats, changed }: { me: Me; pair: PairView; stats: Stats[string]; changed: () => void }) {
  const t = useTheme();
  const toast = useToast();
  const { backend } = useSession();
  const { sb } = backend;
  const partner = pair.partner ? firstName(pair.partner.display_name) : null;
  const run = async (what: PromiseLike<{ error: { message: string } | null }>, ok: string) => {
    const { error } = await what;
    toast(error ? error.message : ok);
    if (!error) changed();
  };
  const { invite } = pair;
  return (
    <>
      <Group>
        <Cell first>
          <PairAvatars me={me} pair={pair} ring={t.card} />
          <View style={{ flex: 1 }}>
            <Txt weight="600">{pairLabel(pair)}</Txt>
            <Txt size={14} color={t.muted}>{partner ? `Paired with ${pair.partner!.display_name}` : invite ? `Invite sent${invite.invitee_name ? ` to ${invite.invitee_name}` : ""}` : "No partner yet"}. {count(stats.swipes, "swipe")}, {count(stats.likes, "like")}</Txt>
          </View>
        </Cell>
        <Inline label="Pair name" value={pair.name ?? ""} placeholder="Optional" max={40} onSave={(name) => void run(sb.from("pairs").update({ name: name || null }).eq("id", pair.id), "Pair renamed")} />
        {!pair.partner && (invite ? (
          <>
            <View style={{ padding: 16 }}><Sep /><InviteShare token={invite.token} inviteeName={invite.invitee_name} inviteeEmail={invite.invitee_email} myName={me.name} /></View>
            <Cell danger label="Cancel invite" onPress={() => confirm({ title: "Cancel this invite?", message: "The link you sent will stop working. You can create a new one afterwards.", label: "Cancel invite", run: () => void run(sb.from("invites").delete().eq("token", invite.token), "Invite cancelled") })} />
          </>
        ) : (
          <Cell action label="Create an invite link" onPress={() => void run(sb.rpc("create_invite", { p_pair: pair.id }), "Invite created")} />
        ))}
      </Group>
      <Group style={{ marginTop: 12 }}>
        <Cell first danger label="Reset passes" onPress={() => confirm({ title: "Reset passes?", message: "Names you swiped left on will come back. Your likes and matches stay.", label: "Reset passes", run: () => void run(sb.rpc("reset_my_swipes", { p_pair: pair.id, p_keep_likes: true }), "Passes reset") })} />
        <Cell danger label="Reset my ratings" onPress={() => confirm({ title: "Reset your ratings?", message: `Clears your ${count(stats.ratings, "star rating")} in this pair.${partner ? ` ${partner}'s stay.` : ""}`, label: "Reset my ratings", run: () => void run(sb.rpc("reset_my_ratings", { p_pair: pair.id }), "Ratings cleared") })} />
        <Cell danger label="Reset all my swipes" onPress={() => confirm({ title: "Reset all your swipes?", message: `Deletes every swipe you've made in this pair (${stats.swipes}), likes included. Matches with ${partner ?? "your partner"} will disappear. This can't be undone.`, label: "Reset all swipes", run: () => void run(sb.rpc("reset_my_swipes", { p_pair: pair.id, p_keep_likes: false }), "All swipes reset") })} />
        <Cell danger label="Leave this pair" onPress={() => confirm({ title: "Leave this pair?", message: `Deletes your swipes and ratings here and unpairs you${partner ? ` from ${partner}` : ""}. This can't be undone.`, label: "Leave pair", run: () => void run(sb.rpc("leave_pair", { p_pair: pair.id }), "You left the pair") })} />
      </Group>
    </>
  );
}

export default function Settings() {
  const t = useTheme();
  const toast = useToast();
  const { top, bottom } = useSafeAreaInsets();
  const { backend, account, refresh } = useSession();
  const [stats, setStats] = useState<Stats>({});
  const [voices, setVoices] = useState<Voice[]>([]);
  const [missing, setMissing] = useState<string[]>([]);
  const [picking, setPicking] = useState(false);
  const [dirty, setDirty] = useState(false); // something changed that the names screen needs to load again
  const pairs = account?.pairs;
  useEffect(() => {
    if (pairs) void backend.stats(pairs).then(setStats, () => {});
  }, [backend, pairs]);
  useEffect(() => {
    void englishVoices().then(setVoices);
    void missingAccents().then(setMissing);
  }, []);
  if (!account || !pairs) return null;
  const { me } = account;

  const changed = () => {
    setDirty(true);
    void refresh();
  };
  const done = () => (dirty || !router.canGoBack() ? router.dismissTo({ pathname: pairs.length ? "/names" : "/onboarding", params: pairs.length ? { visit: String(Date.now()) } : {} }) : router.back());
  const pickVoice = async (id: string) => {
    setPicking(false);
    setVoicePref(id);
    void speakName(SAMPLES[0], () => {}, toast);
    const { error } = await backend.sb.from("profiles").update({ voice: id }).eq("id", me.id);
    if (error) toast("Couldn't save your voice");
    void refresh();
  };
  const voice = voices.find((v) => v.voiceURI === me.voice);

  return (
    <SkyPage>
      <View style={{ paddingTop: top, paddingHorizontal: 8, flexDirection: "row", alignItems: "center", minHeight: top + 48 }}>
        <View style={{ flex: 1, alignItems: "flex-start" }}><TextBtn label="Names" a11y="Back to names" icon={<ChevronLeft size={22} color={t.ink} />} onPress={done} /></View>
        <Serif size={21} accessibilityRole="header">Settings</Serif>
        <View style={{ flex: 1 }} />
      </View>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: bottom + 28 }}>
          <Head>Profile</Head>
          <Group>
            <Cell first>
              <Avatar size={60} name={me.name} url={me.avatar} />
              <View style={{ flex: 1 }}>
                <Txt weight="600">{me.name}</Txt>
                <Txt size={14} color={t.muted}>Signed in with {me.via} as {me.email}</Txt>
              </View>
            </Cell>
            <Inline key={me.name} label="Your name" value={me.name} max={60} onSave={async (name) => {
              if (!name) return;
              const { error } = await backend.sb.from("profiles").update({ display_name: name }).eq("id", me.id);
              toast(error ? error.message : "Name saved");
              void refresh();
            }} />
          </Group>

          <Head>Pronunciation</Head>
          <Group>
            <Cell first label="English voice" onPress={() => setPicking(true)}>
              <Txt color={t.muted} numberOfLines={1} align="right" style={{ flex: 1 }}>{voice?.name ?? "Automatic"}</Txt>
              <ChevronRight size={16} color={t.faint} />
            </Cell>
            {SAMPLES.map((n) => <Cell key={n.name} action label={`Hear ${n.name} (${n.origin})`} onPress={() => void speakName(n, () => {}, toast)} />)}
          </Group>
          <Txt size={13} color={t.skyMuted} style={{ marginTop: 7, marginHorizontal: 16 }}>
            Names are read in the accent they come from, and your chosen voice reads the English ones.{missing.length ? ` This phone has no ${missing.join(" or ")} voice, so those names use another accent.` : ""} To add voices, search for Voices in your phone&apos;s Settings app. Premium and Enhanced ones sound most natural.
          </Txt>

          <Head action={<TextBtn size={14} label="New pair" onPress={() => router.push("/onboarding?new=1")} />}>Your pairs</Head>
          {pairs.length ? pairs.map((p, i) => (
            <View key={p.id} style={{ marginTop: i ? 26 : 0 }}><PairSection me={me} pair={p} stats={stats[p.id] ?? { swipes: 0, likes: 0, ratings: 0 }} changed={changed} /></View>
          )) : (
            <Group><Cell first><Txt color={t.muted}>You&apos;re not in a pair right now.</Txt></Cell><Cell action label="Start a pair" onPress={() => router.push("/onboarding?new=1")} /></Group>
          )}

          <Head>Account</Head>
          <Group>
            <Cell first label="Privacy policy" onPress={() => void openBrowserAsync(`${SITE}/privacy`)} />
            <Cell label="Sign out" onPress={async () => {
              await backend.signOut();
              router.dismissTo("/");
            }} />
            <Cell danger label="Delete my account" onPress={() => confirm({
              title: "Delete your account?",
              message: `Removes you from every pair and permanently deletes your profile, swipes and ratings. This can't be undone.${me.via === "Apple" ? " Apple will ask you to confirm it's you." : ""}`,
              label: "Delete account",
              run: async () => {
                try {
                  if (await backend.deleteAccount(me)) router.dismissTo("/");
                } catch (e) {
                  toast((e as Error).message);
                }
              },
            })} />
          </Group>
        </ScrollView>
      </KeyboardAvoidingView>
      <Sheet open={picking} onClose={() => setPicking(false)} title="English voice" action={<TextBtn muted label="Cancel" onPress={() => setPicking(false)} />}>
        <Group on="sheet">
          {[{ voiceURI: "", name: "Automatic", lang: "" }, ...voices].map((v, i) => (
            <Cell key={v.voiceURI || "auto"} first={!i} label={v.name} onPress={() => void pickVoice(v.voiceURI)}>
              <Txt size={14} color={t.muted} style={{ flex: 1 }}>{v.lang}</Txt>
              {(voice?.voiceURI ?? "") === v.voiceURI && <CheckIcon size={20} color={t.link} />}
            </Cell>
          ))}
        </Group>
      </Sheet>
    </SkyPage>
  );
}

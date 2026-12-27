import { useEffect, useState } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { DEFAULT_PREFS, type Filters } from "@/lib/filters";
import { firstName } from "@/lib/types";
import { Blanket, Para, Screen, Sky, SkyPage } from "~/components/Blanket";
import { ChevronLeft } from "~/components/icons";
import { useToast } from "~/components/Toast";
import { Avatar, Btn, Err, Field, IconBtn, TextBtn, Tip, Txt } from "~/components/ui";
import FilterSteps from "~/features/FilterSteps";
import InviteShare from "~/features/InviteShare";
import type { Invite } from "~/lib/backend";
import { thud } from "~/lib/haptics";
import { useAccount, useSession } from "~/lib/session";
import { R, useTheme } from "~/theme";

type Step = "welcome" | "link" | "invite" | "name" | "share" | "filters";
const AT: Record<Step, number> = { welcome: 0, link: 0, invite: 1, name: 2, share: 3, filters: 3 };

export default function Onboarding() {
  const t = useTheme();
  const toast = useToast();
  const params = useLocalSearchParams<{ new?: string; filters?: string }>();
  const { backend, refresh } = useSession();
  const { me, invites, pairs, geos } = useAccount();
  const adding = params.new === "1";

  const [step, setStep] = useState<Step>(params.filters ? "filters" : adding ? "invite" : "welcome");
  const [way, setWay] = useState<"fwd" | "back">("fwd");
  const [pending, setPending] = useState(invites);
  const [who, setWho] = useState({ name: "", email: "" });
  const [pairName, setPairName] = useState("");
  const [token, setToken] = useState("");
  const [pairId, setPairId] = useState(params.filters ?? "");
  const [joinedWith, setJoinedWith] = useState<string | null>(params.filters ? (pairs.find((p) => p.id === params.filters)?.partner?.display_name ?? null) : null);
  const [prefs, setPrefs] = useState<Filters | null>(null);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [typing, setTyping] = useState(false); // makes room for the keyboard
  useEffect(() => {
    const show = Keyboard.addListener("keyboardWillShow", () => setTyping(true));
    const hide = Keyboard.addListener("keyboardWillHide", () => setTyping(false));
    return () => (show.remove(), hide.remove());
  }, []);
  useEffect(() => {
    if (step === "filters" && pairId) void backend.prefs(pairId).then(setPrefs, () => setPrefs(DEFAULT_PREFS));
  }, [step, pairId, backend]);

  const go = (next: Step, dir: "fwd" | "back" = "fwd") => {
    thud();
    Keyboard.dismiss();
    setErr("");
    setWay(dir);
    setStep(next);
  };
  const accept = async (i: Invite) => {
    setBusy(true);
    setErr("");
    const { data, error } = await backend.sb.rpc("accept_invite", { p_token: i.token });
    setBusy(false);
    if (error) return setErr(error.message);
    setPairId(data as string);
    setJoinedWith(i.inviter_name ?? "Someone");
    go("filters");
  };
  const decline = async (i: Invite) => {
    const { error } = await backend.sb.rpc("decline_invite", { p_token: i.token });
    if (error) return setErr(error.message);
    setPending((l) => l.filter((x) => x.token !== i.token));
  };
  const create = async () => {
    setBusy(true);
    setErr("");
    // if only the invite failed last time, don't make a second pair
    let id = pairId;
    if (!id) {
      const { data, error } = await backend.sb.rpc("create_pair", { p_name: pairName.trim() || null });
      if (error) {
        setErr(error.message);
        return setBusy(false);
      }
      id = data as string;
      setPairId(id);
    }
    const { data, error } = await backend.sb.rpc("create_invite", { p_pair: id, p_email: who.email.trim() || null, p_name: who.name.trim() });
    setBusy(false);
    if (error) return setErr(error.message);
    setToken(data as string);
    go("share");
  };
  const finish = async () => {
    const a = await refresh();
    if (!a) return toast("Couldn't load your pair. Check your connection.");
    router.replace("/names");
    if (joinedWith) setTimeout(() => toast(`You're paired with ${firstName(joinedWith)}!`), 500);
  };
  const pickContact = async () => {
    try {
      const { presentContactPickerAsync } = await import("expo-contacts/legacy");
      const c = await presentContactPickerAsync();
      if (!c) return;
      const email = c.emails?.[0]?.email ?? "";
      setWho({ name: c.firstName ?? c.name ?? "", email });
      setErr(email ? "" : "That contact has no email address. Add one below, or share the invite link instead.");
    } catch {
      setErr("Couldn't open your contacts. Type their details instead.");
    }
  };

  if (step === "filters") {
    if (!prefs) return <SkyPage><Sky me={me.name} partner={joinedWith ?? who.name} /></SkyPage>;
    return (
      <FilterSteps
        me={me.name}
        partner={joinedWith ?? who.name}
        initial={prefs}
        geos={geos}
        onSave={async (f) => !(await backend.sb.from("member_prefs").upsert({ pair_id: pairId, user_id: me.id, ...f })).error}
        onDone={() => void finish()}
        onBack={token ? () => go("share", "back") : undefined}
      />
    );
  }

  const them = firstName(who.name);
  const inviteId = link.match(/invite\/([\w-]+)/)?.[1];
  const openInvite = () => inviteId && router.push({ pathname: "/invite/[token]", params: { token: inviteId } });
  const validEmail = !who.email.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(who.email.trim());
  const back =
    step === "link" ? () => go("welcome", "back")
    : step === "invite" ? () => (adding && pairs.length ? router.back() : go("welcome", "back"))
    : step === "name" && !pairId ? () => go("invite", "back")
    : null;
  const first = pending[0]?.inviter_name;

  return (
    <SkyPage>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <Sky small={typing} me={me.name} partner={who.name || (step === "welcome" ? first : null)} steps={{ at: AT[step], of: 4 }} corner={back && <IconBtn label="Back" onPress={back}><ChevronLeft size={26} color={t.ink} /></IconBtn>} />
        <Blanket screen={step} way={way} style={typing && { flex: 1 }}>
          {step === "welcome" && (
            <Screen
              title={pending.length === 1 && first ? `${firstName(first)} wants to find a name with you` : pending.length ? "You're invited to find a name" : `Hi ${me.name.trim() ? firstName(me.name) : "there"}, let's find a name`}
              foot={<><Btn ghost={!!pending.length} label={pending.length ? "Start my own pair" : "Invite my partner"} onPress={() => go("invite")} /><TextBtn label="I have an invite link" onPress={() => go("link")} /></>}
            >
              <Para>You each swipe through baby names on your own phone. When you both love one, it&apos;s a match.</Para>
              {pending.map((i) => (
                <View key={i.token} style={{ backgroundColor: t.muslin, borderRadius: R.group, padding: 16, marginBottom: 10 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                    <Avatar partner size={60} name={i.inviter_name} url={i.inviter_avatar} />
                    <View style={{ flex: 1 }}>
                      <Txt weight="600">{i.inviter_name ?? "Someone"} invited you</Txt>
                      <Txt size={14} color={t.muted}>to pick baby names together</Txt>
                    </View>
                  </View>
                  <View style={{ flexDirection: "row", gap: 8, marginTop: 14 }}>
                    <Btn ghost style={{ flex: 1, paddingHorizontal: 8 }} disabled={busy} label="Not now" onPress={() => void decline(i)} />
                    <Btn style={{ flex: 1.4, paddingHorizontal: 8 }} disabled={busy} label={busy ? "Pairing you up…" : "Pair up"} onPress={() => void accept(i)} />
                  </View>
                </View>
              ))}
              <Err>{err}</Err>
            </Screen>
          )}
          {step === "link" && (
            <Screen title="Paste your invite link" foot={<Btn disabled={!inviteId} label="Open invite" onPress={openInvite} />}>
              <Para>It&apos;s the link your partner sent you from Namesake.</Para>
              <Field accessibilityLabel="Invite link" placeholder="Paste the link here" keyboardType="url" autoCapitalize="none" autoCorrect={false} returnKeyType="go" value={link} onChangeText={setLink} onSubmitEditing={openInvite} />
            </Screen>
          )}
          {step === "invite" && (
            <Screen title="Who are you picking names with?" foot={<Btn label="Continue" disabled={!who.name.trim() || !validEmail} onPress={() => go("name")} />}>
              <Para>We only use this to address the invite. You send it yourself.</Para>
              <View style={{ gap: 10 }}>
                {Platform.OS !== "web" && <Btn ghost label="Choose from my contacts" onPress={() => void pickContact()} />}
                <Field accessibilityLabel="Their first name" placeholder="Their first name" autoCapitalize="words" autoCorrect={false} returnKeyType="next" value={who.name} onChangeText={(name) => setWho({ ...who, name })} />
                <Field accessibilityLabel="Their email (optional)" placeholder="Their email (optional)" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} returnKeyType="done" value={who.email} onChangeText={(email) => setWho({ ...who, email })} />
              </View>
              <Err>{err}</Err>
              <Tip>With their email, the invite is also waiting when they sign in with that address. You&apos;ll get a link to send them either way.</Tip>
            </Screen>
          )}
          {step === "name" && (
            <Screen title={`You & ${them}`} foot={<Btn disabled={busy} label={busy ? "Setting up…" : "Create invite"} onPress={() => void create()} />}>
              <Para>Give your pair a name if you like. It helps when you&apos;re in more than one.</Para>
              <Field accessibilityLabel="Pair name (optional)" placeholder={`e.g. Baby ${them} & ${firstName(me.name)}`} maxLength={40} returnKeyType="done" value={pairName} onChangeText={setPairName} />
              <Err>{err}</Err>
            </Screen>
          )}
          {step === "share" && (
            <Screen title={`Send ${them} the invite`} foot={<Btn ghost label="Choose my filters" onPress={() => go("filters")} />}>
              <Para>You&apos;ll be paired once they open it and sign in.{who.email ? ` It will also be waiting if they sign in as ${who.email.trim()}.` : ""} You can start without them, and your likes will be saved.</Para>
              <InviteShare token={token} inviteeName={who.name} inviteeEmail={who.email.trim()} myName={me.name} />
            </Screen>
          )}
        </Blanket>
      </KeyboardAvoidingView>
    </SkyPage>
  );
}

import { useCallback, useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { firstName } from "@/lib/types";
import { Nursery, Para } from "~/components/Blanket";
import { Btn, Err, TextBtn } from "~/components/ui";
import SignInButtons from "~/features/SignInButtons";
import type { InvitePreview } from "~/lib/backend";
import { useSession } from "~/lib/session";
import { missingSetup } from "~/lib/supabase";

/** Where invite links open. Signing in happens here too, so the invite is never lost on the way. */
export default function Invite() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const { backend, signedIn, account, refresh } = useSession();
  const [inv, setInv] = useState<InvitePreview | null | "failed">();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const load = useCallback(async () => {
    setInv(undefined);
    try {
      setInv(await backend.preview(token));
    } catch {
      setInv("failed");
    }
  }, [backend, token]);
  useEffect(() => {
    if (signedIn !== null) void load();
  }, [load, signedIn]);

  const home = <Btn label="Go to Namesake" onPress={() => router.replace("/")} />;
  if (inv === "failed" || (missingSetup && signedIn === false && !inv)) return <Nursery title="Couldn't open this invite" foot={<Btn label="Try again" onPress={load} />}><Para>Check your connection, then try again.</Para></Nursery>;
  if (inv === undefined) return <Nursery title="Opening your invite…" />;
  if (!inv) return <Nursery title="Invite not found" foot={home}><Para>This link doesn&apos;t match an invite. Ask whoever sent it for a new one.</Para></Nursery>;
  const who = inv.inviter_name ?? "Someone";
  if (inv.status !== "open")
    return (
      <Nursery partner={inv.inviter_name} title={`This invite has ${inv.status === "accepted" ? "already been used" : inv.status === "declined" ? "been declined" : "expired"}`} foot={home}>
        <Para>Ask {firstName(who)} to send you a new one from Settings in Namesake.</Para>
      </Nursery>
    );

  const accept = async () => {
    setBusy(true);
    setErr("");
    const { data, error } = await backend.sb.rpc("accept_invite", { p_token: token });
    if (error) {
      setErr(error.message);
      return setBusy(false);
    }
    await refresh();
    router.replace({ pathname: "/onboarding", params: { filters: data as string } });
  };
  return (
    <Nursery
      me={inv.invitee_name ?? ""}
      partner={inv.inviter_name}
      title={`${inv.invitee_name ? `${firstName(inv.invitee_name)}, ` : ""}${firstName(who)} wants to pick a baby name with you`}
      foot={signedIn ? <><Btn disabled={busy || !account} label={busy ? "Pairing you up…" : `Pair up with ${firstName(who)}`} onPress={accept} /><Err>{err}</Err><TextBtn label="Not now" onPress={() => router.replace("/")} /></> : <SignInButtons />}
    >
      <Para>You&apos;ll each swipe through names on your own phone. When you both swipe right on the same one, it&apos;s a match.</Para>
    </Nursery>
  );
}

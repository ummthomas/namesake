import { Redirect } from "expo-router";
import { Nursery, Para, SkyPage } from "~/components/Blanket";
import { Btn, TextBtn } from "~/components/ui";
import Login from "~/features/Login";
import { useSession } from "~/lib/session";

/** Decides where to start: signing in, setting up a pair, or the names. */
export default function Start() {
  const { signedIn, account, failed, refresh, backend } = useSession();
  if (signedIn === false) return <Login />;
  if (account) return <Redirect href={account.pairs.length ? "/names" : "/onboarding"} />;
  if (failed)
    return (
      <Nursery title="Couldn't load your names" foot={<><Btn label="Try again" onPress={() => void refresh()} /><TextBtn label="Sign out" onPress={() => void backend.signOut()} /></>}>
        <Para>Check your connection, then try again. Your swipes are safe.</Para>
      </Nursery>
    );
  return <SkyPage>{null}</SkyPage>;
}

import { useEffect, useState } from "react";
import { View } from "react-native";
import * as Apple from "expo-apple-authentication";
import { GoogleLogo } from "~/components/icons";
import { Err, Press, Txt } from "~/components/ui";
import { signInWithApple, signInWithGoogle } from "~/lib/sign-in";
import { missingSetup } from "~/lib/supabase";
import { R, useTheme } from "~/theme";

/** Apple and Google, equally prominent. The session notices when either works. */
export default function SignInButtons() {
  const t = useTheme();
  const [hasApple, setHasApple] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => void Apple.isAvailableAsync().then(setHasApple, () => {}), []);
  const go = async (how: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setErr("");
    try {
      await how();
    } catch (e) {
      setErr(`Sign-in didn't finish: ${(e as Error).message}`);
    }
    setBusy(false);
  };
  if (missingSetup) return <Err>This build has no server set up. Fill in mobile/.env.local, then start it again.</Err>;
  return (
    <View style={{ gap: 10 }}>
      {hasApple && (
        <Apple.AppleAuthenticationButton
          buttonType={Apple.AppleAuthenticationButtonType.CONTINUE}
          buttonStyle={t.dark ? Apple.AppleAuthenticationButtonStyle.WHITE : Apple.AppleAuthenticationButtonStyle.BLACK}
          cornerRadius={27}
          style={{ height: 54, opacity: busy ? 0.4 : 1 }}
          onPress={() => void go(signInWithApple)}
        />
      )}
      <Press disabled={busy} onPress={() => void go(signInWithGoogle)} style={{ height: 54, borderRadius: R.pill, backgroundColor: "#fff", borderWidth: 1, borderColor: "#DADCE0", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 }}>
        <GoogleLogo />
        <Txt size={18} weight="600" color="#1F1F1F">Continue with Google</Txt>
      </Press>
      <Err>{err}</Err>
    </View>
  );
}

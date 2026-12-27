import { useEffect } from "react";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ToastProvider } from "~/components/Toast";
import { SessionProvider, useSession } from "~/lib/session";
import { useTheme } from "~/theme";

void SplashScreen.preventAutoHideAsync();

function Screens() {
  const t = useTheme();
  const { signedIn, account, failed } = useSession();
  const [fonts, fontError] = useFonts({
    "Fraunces-Display": require("../../assets/fonts/Fraunces-Display.ttf"),
    "Fraunces-Title": require("../../assets/fonts/Fraunces-Title.ttf"),
    "Fraunces-Quote": require("../../assets/fonts/Fraunces-Quote.ttf"),
  });
  const ready = (fonts || !!fontError) && (signedIn === false || !!account || failed);
  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);
  useEffect(() => void SystemUI.setBackgroundColorAsync(t.sky), [t.sky]);
  if (!fonts && !fontError) return null;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.sky } }}>
      <Stack.Screen name="index" options={{ animation: "none" }} />
      <Stack.Screen name="invite/[token]" options={{ animation: "fade" }} />
      <Stack.Protected guard={!!signedIn && !!account}>
        <Stack.Screen name="names" options={{ animation: "fade", gestureEnabled: false }} />
        <Stack.Screen name="onboarding" options={{ animation: "fade", gestureEnabled: false }} />
        <Stack.Screen name="settings" />
      </Stack.Protected>
    </Stack>
  );
}

export default function Layout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="auto" />
        <SessionProvider>
          <ToastProvider>
            <Screens />
          </ToastProvider>
        </SessionProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, StyleSheet, View } from "react-native";
import Animated, { SlideInUp, SlideOutUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "~/theme";
import { Txt } from "./ui";

const Ctx = createContext<(m: string) => void>(() => {});
export const useToast = () => useContext(Ctx);

/** A short message that drops from the top, over everything. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const t = useTheme();
  const { top } = useSafeAreaInsets();
  const [msg, setMsg] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const toast = useCallback((m: string) => {
    setMsg(m);
    AccessibilityInfo.announceForAccessibility(m);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(""), 2200);
  }, []);
  return (
    <Ctx.Provider value={toast}>
      {children}
      <View style={[StyleSheet.absoluteFill, { alignItems: "center", paddingTop: top + 8, pointerEvents: "none" }]}>
        {!!msg && (
          <Animated.View entering={SlideInUp.duration(320)} exiting={SlideOutUp.duration(260)} style={{ backgroundColor: t.ink, borderRadius: 24, paddingHorizontal: 18, paddingVertical: 11, maxWidth: "92%", boxShadow: "0 8px 24px rgba(0,0,0,.18)" }}>
            <Txt size={15} weight="500" color={t.card} align="center">{msg}</Txt>
          </Animated.View>
        )}
      </View>
    </Ctx.Provider>
  );
}

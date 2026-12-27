import { useCallback, useEffect, useState, type ReactNode } from "react";
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { useTheme } from "~/theme";
import { Scallops } from "./Blanket";
import { Serif, Sep } from "./ui";

const EASE = { duration: 380, easing: Easing.bezier(0.32, 0.72, 0, 1) };

/** A bottom sheet with the blanket's edge. Drag the top down, or tap outside, to close it. Put it last on its screen. */
export default function Sheet({ open, onClose, title, action, footer, children }: { open: boolean; onClose: () => void; title: string; action?: ReactNode; footer?: ReactNode; children: ReactNode }) {
  const t = useTheme();
  const { height } = useWindowDimensions();
  const { top, bottom } = useSafeAreaInsets();
  const [mounted, setMounted] = useState(open);
  const y = useSharedValue(height);
  if (open && !mounted) setMounted(true);

  const gone = useCallback(() => setMounted(false), []);
  useEffect(() => {
    if (!mounted) return;
    y.value = withTiming(open ? 0 : height, EASE, (done) => {
      if (done && !open) scheduleOnRN(gone);
    });
  }, [open, mounted, height, y, gone]);

  const drag = usePanGesture({
    activeOffsetY: 6,
    onUpdate: (e) => {
      y.value = Math.max(0, e.translationY);
    },
    onDeactivate: (e) => {
      if (e.translationY > 120 || (e.velocityY > 500 && e.translationY > 30)) scheduleOnRN(onClose);
      else y.value = withTiming(0, EASE);
    },
  });
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const fade = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, y.value / (height * 0.6)) }));

  if (!mounted) return null;
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 40, justifyContent: "flex-end" }]} accessibilityViewIsModal onAccessibilityEscape={onClose}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(10,6,24,.4)" }, fade]}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Close" />
      </Animated.View>
      <KeyboardAvoidingView behavior="padding" style={{ maxHeight: height - top - 38, flexShrink: 1 }}>
        <Animated.View style={[{ backgroundColor: t.card, flexShrink: 1 }, slide]}>
          <Scallops />
          <GestureDetector gesture={drag}>
            <View style={{ paddingTop: 15, paddingHorizontal: 18, paddingBottom: 6 }}>
              <View style={{ width: 36, height: 5, borderRadius: 3, backgroundColor: t.faint, opacity: 0.7, alignSelf: "center", marginBottom: 10 }} />
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 40 }}>
                <Serif size={25} accessibilityRole="header">{title}</Serif>
                {action}
              </View>
            </View>
          </GestureDetector>
          <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: footer ? 12 : bottom + 20 }}>
            {children}
          </ScrollView>
          {footer && (
            <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: bottom + 12 }}>
              <Sep inset={0} />
              {footer}
            </View>
          )}
          <View style={{ position: "absolute", left: 0, right: 0, top: "100%", height: 500, backgroundColor: t.card }} />
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

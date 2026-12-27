import { Platform } from "react-native";
import * as Haptics from "expo-haptics";

const quiet = (p: Promise<void>) => void p.catch(() => {});
const on = Platform.OS !== "web";

/** A tick: changing tab, crossing the swipe line, small choices. */
export const tick = () => on && quiet(Haptics.selectionAsync());
/** A press that decides something. */
export const thud = (firm = false) => on && quiet(Haptics.impactAsync(firm ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light));
/** It's a match. */
export const cheer = () => on && quiet(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));

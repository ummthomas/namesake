import { useColorScheme, type ViewStyle } from "react-native";
import type { Gender } from "@/lib/types";

/** The design tokens, as in the website's globals.css. See DESIGN.md. Take values from here, not from hex codes. */
const light = {
  dark: false,
  sky: "#CFE4F8", puff: "#E6F1FC", skyMuted: "#4A5273",
  card: "#FFFFFF", muslin: "#F2F0F7", well: "rgba(34,29,51,.08)", skyWell: "#C1D4E8", seg: "#FFFFFF",
  ink: "#221D33", muted: "#77728A", faint: "#B4AFC2", sep: "rgba(60,50,90,.13)", tap: "rgba(34,29,51,.07)",
  primary: "#D02C50", onPrimary: "#FFFFFF", link: "#D02C50", brand: "#EC4466", brandBg: "#FDE6EB",
  yes: "#14924F", yesInk: "#FFFFFF", gold: "#EF9F22", recBg: "#FCEBC8", recInk: "#6F4300", danger: "#E0352B",
  f: "#D24A72", fBg: "#FCE7EE", m: "#3A6FC4", mBg: "#E4EDFB", u: "#2F8762", uBg: "#DFF2E8",
  thread: "#F3A3B7", cord: "#7E8FB0", wood: "#D9A670", woodlit: "#F0CFA3",
};
export type Theme = typeof light;
const dark: Theme = {
  dark: true,
  sky: "#26305F", puff: "#3A4580", skyMuted: "#B7C0E4",
  card: "#17151F", muslin: "#24212F", well: "rgba(242,240,247,.08)", skyWell: "#363F6B", seg: "#403A52",
  ink: "#F2F0F7", muted: "#9D98AF", faint: "#57526A", sep: "rgba(235,230,255,.12)", tap: "rgba(255,255,255,.08)",
  primary: "#D02C50", onPrimary: "#FFFFFF", link: "#FF8CA3", brand: "#FF5C7D", brandBg: "#3A1522",
  yes: "#3DD68C", yesInk: "#06210F", gold: "#F7B24A", recBg: "#3B2A0C", recInk: "#FFD48A", danger: "#FF5A4E",
  f: "#F27DA0", fBg: "#3A1826", m: "#77A3EC", mBg: "#15223A", u: "#5CC292", uBg: "#11291E",
  thread: "#8C4660", cord: "#8E99C4", wood: "#B98A58", woodlit: "#DDB684",
};

/** Felt is the same by day and night, so what's drawn on it is always `onFelt`. */
export const FELT = { peach: "#FFB48F", butter: "#FFD766", mint: "#A9DCC0", rose: "#F58AA5", lilac: "#C3B1F2", onFelt: "#221D33" };

export const R = { card: 30, group: 22, field: 18, pill: 999 };
export const GUTTER = 16;

export const useTheme = (): Theme => (useColorScheme() === "dark" ? dark : light);
export const genderInk = (t: Theme, g: Gender) => ({ f: t.f, m: t.m, u: t.u })[g];
export const genderBg = (t: Theme, g: Gender) => ({ f: t.fBg, m: t.mBg, u: t.uBg })[g];

export const lift = (t: Theme): ViewStyle =>
  t.dark ? { boxShadow: "0 0 0 1px rgba(255,255,255,.07)" } : { boxShadow: "0 1px 2px rgba(34,45,90,.07), 0 14px 34px rgba(34,45,90,.14)" };
export const float = (t: Theme): ViewStyle => (t.dark ? { boxShadow: "0 0 0 1px rgba(255,255,255,.08)" } : { boxShadow: "0 4px 16px rgba(34,45,90,.15)" });

import type { ExpoConfig } from "expo/config";

/** The website: invite links point here, and it answers name lookups and account deletion. */
const site = process.env.EXPO_PUBLIC_SITE_URL;
const host = site ? new URL(site).host : null;

const config: ExpoConfig = {
  name: "Namesake",
  slug: "namesake",
  version: "1.0.0",
  scheme: "namesake",
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "automatic",
  backgroundColor: "#CFE4F8",
  ios: {
    // permanent once the first build is uploaded to App Store Connect
    bundleIdentifier: "uk.co.tommoore.namesake",
    supportsTablet: false,
    usesAppleSignIn: true,
    associatedDomains: host ? [`applinks:${host}`] : [],
    config: { usesNonExemptEncryption: false },
  },
  web: { favicon: "./assets/favicon.png", bundler: "metro" },
  plugins: [
    "expo-router",
    "expo-font",
    "expo-web-browser",
    "expo-localization",
    "expo-apple-authentication",
    ["expo-contacts", { contactsPermission: "Namesake uses the one contact you choose to address your invite." }],
    ["expo-splash-screen", { image: "./assets/splash-icon.png", imageWidth: 180, backgroundColor: "#CFE4F8", dark: { image: "./assets/splash-icon.png", backgroundColor: "#26305F" } }],
  ],
  experiments: { typedRoutes: false },
};

export default config;

import type { ExpoConfig } from "expo/config";

// The public web origin doubles as the Universal Link / App Link host.
const siteUrl = process.env.EXPO_PUBLIC_SITE_URL ?? "https://gala.example";
const linkHost = new URL(siteUrl).host.replace(/:\d+$/, "");
const LINK_PATHS = ["/p", "/place", "/u", "/c"];

const config: ExpoConfig = {
  name: "Gala",
  slug: "gala",
  scheme: "gala",
  version: "0.1.0",
  orientation: "portrait",
  userInterfaceStyle: "automatic",
  icon: "./assets/icon.png",
  ios: {
    bundleIdentifier: "ph.gala.app",
    supportsTablet: true,
    associatedDomains: [`applinks:${linkHost}`],
    infoPlist: {
      NSPhotoLibraryUsageDescription: "Gala uses your photo library so you can add photos to your posts.",
      NSCameraUsageDescription: "Gala uses the camera so you can take photos for your posts.",
      NSLocationWhenInUseUsageDescription: "Gala uses your location only when you ask for places near you.",
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: "ph.gala.app",
    adaptiveIcon: { foregroundImage: "./assets/adaptive-icon.png", backgroundColor: "#FBFAF7" },
    intentFilters: [
      {
        action: "VIEW",
        autoVerify: true,
        data: LINK_PATHS.map((pathPrefix) => ({ scheme: "https", host: linkHost, pathPrefix })),
        category: ["BROWSABLE", "DEFAULT"],
      },
    ],
  },
  plugins: [
    "expo-router",
    "expo-secure-store",
    "expo-font",
    [
      "expo-image-picker",
      { photosPermission: "Gala uses your photo library so you can add photos to your posts." },
    ],
    [
      "expo-location",
      { locationWhenInUsePermission: "Gala uses your location only when you ask for places near you." },
    ],
    ["expo-splash-screen", { image: "./assets/splash.png", backgroundColor: "#FBFAF7", dark: { backgroundColor: "#0E0D0C" }, imageWidth: 160 }],
  ],
  experiments: { typedRoutes: false },
  extra: { siteUrl },
};

export default config;

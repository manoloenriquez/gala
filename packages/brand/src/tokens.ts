/**
 * Gala design tokens — the single source for both apps.
 * Web mirrors these as CSS custom properties (apps/web/src/app/globals.css);
 * native reads them directly. See docs/design/design-system.md.
 */

export const palette = {
  light: {
    background: "#FBFAF7", // warm paper
    surface: "#FFFFFF",
    surfaceMuted: "#F3F1EC",
    surfaceSunken: "#ECE9E2",
    label: "#1C1A17", // ink
    labelSecondary: "#6B665E",
    labelTertiary: "#9A948A",
    separator: "rgba(28, 26, 23, 0.08)",
    separatorStrong: "rgba(28, 26, 23, 0.16)",
    accent: "#C2452A", // laterite — saves, primary actions
    accentPressed: "#A73A23",
    onAccent: "#FFFFFF",
    accentSoft: "rgba(194, 69, 42, 0.10)",
    success: "#2F7D4F",
    warning: "#A86A12",
    danger: "#B3261E",
    scrim: "rgba(14, 13, 12, 0.45)",
    chrome: "rgba(251, 250, 247, 0.78)", // translucent bars
  },
  dark: {
    background: "#0E0D0C",
    surface: "#171614",
    surfaceMuted: "#211F1C",
    surfaceSunken: "#2A2724",
    label: "#F4F1EC",
    labelSecondary: "#A8A29A",
    labelTertiary: "#77716A",
    separator: "rgba(244, 241, 236, 0.10)",
    separatorStrong: "rgba(244, 241, 236, 0.18)",
    accent: "#EE6A4C",
    accentPressed: "#D85A3D",
    onAccent: "#1A0A05",
    accentSoft: "rgba(238, 106, 76, 0.16)",
    success: "#5DBB83",
    warning: "#E0A247",
    danger: "#F2726A",
    scrim: "rgba(0, 0, 0, 0.6)",
    chrome: "rgba(14, 13, 12, 0.72)",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ColorToken = keyof (typeof palette)["light"];

/** 4-pt spacing scale. */
export const space = { 0: 0, 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48, 16: 64 } as const;

export const radius = { xs: 6, sm: 10, md: 12, lg: 16, xl: 20, sheet: 24, pill: 999 } as const;

/**
 * Type scale. Display uses Instrument Serif (OFL); everything else is the platform's system
 * face (SF Pro / Roboto / system-ui). Tracking tightens as size grows.
 */
export const type = {
  display: { size: 40, line: 44, tracking: -0.6, weight: "400", family: "serif" },
  title1: { size: 30, line: 34, tracking: -0.4, weight: "400", family: "serif" },
  title2: { size: 22, line: 28, tracking: -0.3, weight: "600", family: "sans" },
  title3: { size: 18, line: 24, tracking: -0.2, weight: "600", family: "sans" },
  body: { size: 16, line: 24, tracking: -0.1, weight: "400", family: "sans" },
  callout: { size: 15, line: 21, tracking: -0.1, weight: "400", family: "sans" },
  subhead: { size: 14, line: 19, tracking: -0.05, weight: "500", family: "sans" },
  footnote: { size: 13, line: 18, tracking: 0, weight: "400", family: "sans" },
  caption: { size: 12, line: 16, tracking: 0.1, weight: "500", family: "sans" },
} as const;

export const fonts = {
  serif: "InstrumentSerif",
  serifItalic: "InstrumentSerif-Italic",
} as const;

/** Motion: critically damped springs by default; bounce only after a flick. */
export const motion = {
  spring: { damping: 1.0, response: 0.35 },
  springMomentum: { damping: 0.82, response: 0.35 },
  pressScale: 0.97,
  durationFast: 120,
  durationBase: 220,
  durationSlow: 320,
  easeOut: [0.22, 1, 0.36, 1] as const,
} as const;

/** Minimum interactive size (Apple HIG 44pt, Material 48dp — we use 44 with 48 on Android). */
export const hitTarget = { ios: 44, android: 48, web: 44 } as const;

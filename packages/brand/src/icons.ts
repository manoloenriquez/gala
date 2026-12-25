/**
 * Gala's original icon set: 24×24, 1.75 stroke, round caps/joins, no fills unless noted.
 * Path data only, so web (inline <svg>) and native (react-native-svg) render identically.
 */

/** Rounded-rectangle path helper. */
const rr = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 -${r} ${r}h-${w - 2 * r}a${r} ${r} 0 0 1 -${r} -${r}v-${h - 2 * r}a${r} ${r} 0 0 1 ${r} -${r}Z`;
const circle = (cx: number, cy: number, r: number) =>
  `M${cx + r} ${cy}a${r} ${r} 0 1 1 -${2 * r} 0a${r} ${r} 0 1 1 ${2 * r} 0Z`;

export interface IconDef {
  paths: string[];
  /** Render paths filled (with the current color) instead of stroked. */
  fill?: boolean;
}

const bookmark = "M7 3.75h10a1.25 1.25 0 0 1 1.25 1.25v15.25L12 16.25l-6.25 4V5A1.25 1.25 0 0 1 7 3.75Z";

export const icons = {
  discover: { paths: [rr(4, 4, 7, 9, 2), rr(13, 4, 7, 6, 2), rr(4, 15, 7, 5, 2), rr(13, 12, 7, 8, 2)] },
  search: { paths: [circle(11, 11, 6.5), "m16 16 4 4"] },
  create: { paths: [rr(4, 4, 16, 16, 5), "M12 8.5v7M8.5 12h7"] },
  bookmark: { paths: [bookmark] },
  bookmarkFill: { paths: [bookmark], fill: true },
  profile: { paths: [circle(12, 8.5, 3.5), "M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"] },
  share: {
    paths: ["M12 14.5V3.75", "m8.25 7.25 3.75-3.5 3.75 3.5", "M8 10.5H6.5a1.5 1.5 0 0 0-1.5 1.5v7a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5v-7a1.5 1.5 0 0 0-1.5-1.5H16"],
  },
  pin: { paths: ["M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z", circle(12, 10, 2.25)] },
  directions: { paths: ["M12 3.25 20.75 12 12 20.75 3.25 12Z", "M9.75 14v-2.5a1 1 0 0 1 1-1h4", "m12.75 8.5 2 2-2 2"] },
  chevronLeft: { paths: ["m14.5 5-7 7 7 7"] },
  chevronRight: { paths: ["m9.5 5 7 7-7 7"] },
  chevronDown: { paths: ["m5 9.5 7 7 7-7"] },
  close: { paths: ["M6 6l12 12M18 6 6 18"] },
  more: { paths: ["M6 12h.01M12 12h.01M18 12h.01"] },
  flag: { paths: ["M6 21V4", "M6 4.5h11l-2.25 4.25L17 13H6"] },
  settings: { paths: ["M4 7h8.5M17.5 7H20M4 17h2.5M11.5 17H20", circle(15, 7, 2.25), circle(9, 17, 2.25)] },
  check: { paths: ["m5 12.5 4.5 4.5L19 7.5"] },
  image: { paths: [rr(3.5, 5, 17, 14, 3), "m3.5 16 4.6-4.6a1.5 1.5 0 0 1 2.1 0L16 17.25", circle(15.5, 10, 1.5)] },
  link: {
    paths: ["M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1", "M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"],
  },
  calendar: { paths: [rr(4, 5, 16, 15, 3), "M4 10h16M8.5 3v4M15.5 3v4"] },
  trash: { paths: ["M4.5 7h15", "M9.5 7V5.25A1.25 1.25 0 0 1 10.75 4h2.5a1.25 1.25 0 0 1 1.25 1.25V7", "M6.5 7l.9 12.1a1.5 1.5 0 0 0 1.5 1.4h6.2a1.5 1.5 0 0 0 1.5-1.4L17.5 7"] },
  lock: { paths: [rr(5, 10.5, 14, 9.5, 2.5), "M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"] },
  globe: { paths: [circle(12, 12, 8.5), "M3.5 12h17", "M12 3.5c2.4 2.6 3.5 5.5 3.5 8.5s-1.1 5.9-3.5 8.5c-2.4-2.6-3.5-5.5-3.5-8.5s1.1-5.9 3.5-8.5Z"] },
  edit: { paths: ["M14.25 5.75l4 4", "M4.75 19.25l1-4.25L15.6 5.15a1.8 1.8 0 0 1 2.55 0l.7.7a1.8 1.8 0 0 1 0 2.55L9 18.25Z"] },
  collections: { paths: [rr(4.5, 8, 15, 12, 3), "M7 4.75h10"] },
  shield: { paths: ["M12 3.5 19 6v5.5c0 4.4-3 7.7-7 9-4-1.3-7-4.6-7-9V6Z", "m9 12 2 2 4-4"] },
  external: { paths: ["M8 16 16 8", "M9.5 8H16v6.5"] },
  refresh: { paths: ["M19 12a7 7 0 1 1-2.05-4.95", "M19 4.5V8h-3.5"] },
  filter: { paths: ["M4 6.5h16M7 12h10M10 17.5h4"] },
  plus: { paths: ["M12 5v14M5 12h14"] },
  minus: { paths: ["M5 12h14"] },
  grip: { paths: ["M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"] },
  info: { paths: [circle(12, 12, 8.5), "M12 11v5", "M12 8h.01"] },
} satisfies Record<string, IconDef>;

export type IconName = keyof typeof icons;

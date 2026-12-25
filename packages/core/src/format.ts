import { BUDGETS, OCCASIONS, type BudgetLevel, type OccasionSlug } from "@gala/validation";

/** 1234 → "1.2k", 999 → "999". Engagement numbers are shown compactly, never rounded up. */
export function formatCount(n: number): string {
  if (n < 1000) return String(n);
  if (n < 10_000) return `${Math.floor(n / 100) / 10}k`.replace(".0k", "k");
  if (n < 1_000_000) return `${Math.floor(n / 1000)}k`;
  return `${Math.floor(n / 100_000) / 10}M`.replace(".0M", "M");
}

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["week", 7 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
];

/** "3d ago"-style compact relative time. */
export function formatRelativeTime(date: string | Date, now: Date = new Date()): string {
  const then = typeof date === "string" ? new Date(date) : date;
  const seconds = Math.max(0, (now.getTime() - then.getTime()) / 1000);
  if (seconds < 60) return "Just now";
  for (const [unit, size] of UNITS) {
    if (seconds >= size) {
      const v = Math.floor(seconds / size);
      const short = { year: "y", month: "mo", week: "w", day: "d", hour: "h", minute: "m" }[unit as string];
      return `${v}${short} ago`;
    }
  }
  return "Just now";
}

export function budgetInfo(level: number | null | undefined) {
  return BUDGETS.find((b) => b.level === (level as BudgetLevel)) ?? null;
}

export function occasionLabel(slug: string): string {
  return OCCASIONS.find((o) => o.slug === (slug as OccasionSlug))?.label ?? slug;
}

export function initials(name: string): string {
  const parts = name
    .replace(/[^\p{L}\p{N}\s&]/gu, " ")
    .split(/\s+/)
    .filter((p) => p && p !== "&");
  const first = parts[0]?.[0] ?? "?";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

/** Deterministic, calm avatar tint for people without a photo. */
export function avatarTint(seed: string): string {
  const tints = ["#C9B8A8", "#A9B8A4", "#A7B4C2", "#C4A9A2", "#B7AFC6", "#C8BE9C"];
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return tints[h % tints.length]!;
}

export function pluralize(n: number, one: string, many = `${one}s`): string {
  return `${formatCount(n)} ${n === 1 ? one : many}`;
}

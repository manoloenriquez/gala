const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
const DAY_LABEL: Record<(typeof DAYS)[number], string> = {
  mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu", fri: "Fri", sat: "Sat", sun: "Sun",
};

export type OpeningHours = Partial<Record<(typeof DAYS)[number], [string, string][]>>;

/**
 * Formats opening hours. Unverified hours are always labelled — the UI must never present
 * them as confirmed fact.
 */
export function formatHours(hours: unknown, verified: boolean): { lines: string[]; label: string } | null {
  if (!hours || typeof hours !== "object") return null;
  const h = hours as OpeningHours;
  const lines: string[] = [];
  for (const d of DAYS) {
    const ranges = h[d];
    if (!ranges) continue;
    lines.push(`${DAY_LABEL[d]}  ${ranges.length ? ranges.map(([a, b]) => `${a}–${b}`).join(", ") : "Closed"}`);
  }
  if (!lines.length) return null;
  return { lines, label: verified ? "Hours" : "Hours (unverified — check before you go)" };
}

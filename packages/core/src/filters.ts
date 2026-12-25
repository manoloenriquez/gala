import { budgetInfo, occasionLabel } from "./format";
import { searchFiltersSchema, type SearchFilters } from "@gala/validation";

type ParamSource = URLSearchParams | Record<string, string | string[] | undefined>;

/** Parse URL/query params into validated filters. Invalid values are dropped, never thrown. */
export function parseFilters(input: ParamSource): SearchFilters {
  const obj: Record<string, string | string[]> = {};
  if (input instanceof URLSearchParams) {
    for (const key of new Set(input.keys())) {
      const all = input.getAll(key);
      obj[key] = all.length > 1 ? all : (all[0] ?? "");
    }
  } else {
    for (const [k, v] of Object.entries(input)) if (v !== undefined && v !== "") obj[k] = v;
  }
  const parsed = searchFiltersSchema.safeParse(obj);
  if (!parsed.success) return {};
  return Object.fromEntries(
    Object.entries(parsed.data).filter(([, v]) => v !== undefined && !(Array.isArray(v) && v.length === 0)),
  ) as SearchFilters;
}

const ORDER: (keyof SearchFilters)[] = ["q", "category", "neighborhood", "tags", "occasion", "budget", "sort", "lat", "lng", "radius"];

export function filtersToSearchParams(filters: SearchFilters): URLSearchParams {
  const sp = new URLSearchParams();
  for (const key of ORDER) {
    const v = filters[key];
    if (v === undefined || v === null || v === "") continue;
    if (Array.isArray(v)) {
      if (v.length) sp.set(key, v.join(","));
    } else sp.set(key, String(v));
  }
  return sp;
}

export function hasActiveFilters(f: SearchFilters): boolean {
  return Boolean(f.q || f.category || f.neighborhood || f.tags?.length || f.occasion || f.budget || f.lat != null);
}

/** Toggle helper for chip UIs: selecting the active value clears it. */
export function toggleFilter<K extends keyof SearchFilters>(f: SearchFilters, key: K, value: SearchFilters[K]): SearchFilters {
  const next = { ...f };
  if (next[key] === value) delete next[key];
  else next[key] = value;
  return next;
}

/** Human summary used for result headings and screen-reader announcements. */
export function describeFilters(
  f: SearchFilters,
  lookups: { categories?: { slug: string; name: string }[]; neighborhoods?: { slug: string; name: string }[] } = {},
): string {
  const parts: string[] = [];
  if (f.q) parts.push(`“${f.q}”`);
  if (f.category) parts.push(lookups.categories?.find((c) => c.slug === f.category)?.name ?? f.category);
  if (f.neighborhood) parts.push(`in ${lookups.neighborhoods?.find((n) => n.slug === f.neighborhood)?.name ?? f.neighborhood}`);
  if (f.occasion) parts.push(occasionLabel(f.occasion).toLowerCase());
  if (f.budget) parts.push(`up to ${budgetInfo(f.budget)?.symbol ?? ""}`);
  if (f.tags?.length) parts.push(f.tags.map((t) => `#${t}`).join(" "));
  if (f.lat != null) parts.push("near you");
  return parts.join(" · ");
}

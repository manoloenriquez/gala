import type { SearchFilters } from "@gala/validation";
import { filtersToSearchParams } from "./filters";

/**
 * Canonical, shareable paths. The same paths are served by the web app and claimed by the
 * native app via Universal Links / App Links, so a shared link opens in-app where installed.
 */
export const paths = {
  home: () => "/",
  post: (id: string) => `/p/${id}`,
  place: (slug: string) => `/place/${slug}`,
  profile: (username: string) => `/u/${username}`,
  collection: (id: string) => `/c/${id}`,
  search: (filters: SearchFilters = {}) => {
    const qs = filtersToSearchParams(filters).toString();
    return qs ? `/search?${qs}` : "/search";
  },
};

export function absoluteUrl(siteUrl: string, path: string): string {
  return `${siteUrl.replace(/\/$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Parse an incoming https or custom-scheme link into an app route. Unknown links return null. */
export function routeFromUrl(url: string): { kind: "post" | "place" | "profile" | "collection"; id: string } | null {
  let pathname: string;
  try {
    const u = new URL(url);
    pathname = u.protocol === "gala:" ? `/${u.host}${u.pathname}` : u.pathname;
  } catch {
    return null;
  }
  const m = pathname.match(/^\/(p|place|u|c)\/([A-Za-z0-9_-]{1,80})\/?$/);
  if (!m) return null;
  const kind = ({ p: "post", place: "place", u: "profile", c: "collection" } as const)[m[1] as "p" | "place" | "u" | "c"];
  return { kind, id: m[2]! };
}

export type MapsProvider = "apple" | "google";

/** Directions deep link. Apple Maps on iOS, Google Maps elsewhere (falls back to web). */
export function directionsUrl(
  place: { name: string; lat: number | null; lng: number | null; address?: string | null },
  provider: MapsProvider,
): string | null {
  const hasCoords = place.lat != null && place.lng != null;
  if (!hasCoords && !place.address) return null;
  const dest = hasCoords ? `${place.lat},${place.lng}` : (place.address as string);
  if (provider === "apple") {
    return `https://maps.apple.com/?daddr=${encodeURIComponent(dest)}&q=${encodeURIComponent(place.name)}`;
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}`;
}

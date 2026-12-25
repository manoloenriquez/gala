import { describe, expect, it } from "vitest";
import {
  cardAspectRatio,
  describeFilters,
  directionsUrl,
  filtersToSearchParams,
  fitWithin,
  formatCount,
  formatHours,
  formatRelativeTime,
  initials,
  parseFilters,
  paths,
  postMediaPath,
  publicMediaUrl,
  routeFromUrl,
  toGalaError,
  toggleFilter,
} from "../index";

describe("filters", () => {
  it("round-trips through URL params", () => {
    const f = { q: "ube", category: "desserts", neighborhood: "bgc", tags: ["ube", "date-idea"], budget: 2 };
    const sp = filtersToSearchParams(f);
    expect(sp.toString()).toBe("q=ube&category=desserts&neighborhood=bgc&tags=ube%2Cdate-idea&budget=2");
    expect(parseFilters(sp)).toEqual(f);
  });

  it("drops junk instead of throwing (shared URLs are untrusted)", () => {
    expect(parseFilters(new URLSearchParams("budget=9&occasion=x&category=Bad Slug&q=ok"))).toEqual({ q: "ok" });
    expect(parseFilters({ tags: ["a", "b"], sort: "new" })).toEqual({ tags: ["a", "b"], sort: "new" });
  });

  it("toggles chips", () => {
    expect(toggleFilter({ category: "cafes" }, "category", "cafes")).toEqual({});
    expect(toggleFilter({}, "category", "cafes")).toEqual({ category: "cafes" });
  });

  it("describes filters for headings", () => {
    expect(
      describeFilters(
        { q: "coffee", neighborhood: "bgc", occasion: "date-night", budget: 2 },
        { neighborhoods: [{ slug: "bgc", name: "BGC" }] },
      ),
    ).toBe("“coffee” · in BGC · date night · up to ₱₱");
  });
});

describe("links", () => {
  it("builds canonical paths", () => {
    expect(paths.post("abc")).toBe("/p/abc");
    expect(paths.search({ category: "cafes" })).toBe("/search?category=cafes");
    expect(paths.search()).toBe("/search");
  });

  it("parses universal links and custom-scheme links", () => {
    expect(routeFromUrl("https://gala.example/p/2b1c0c1e-1111-4111-8111-111111111111")).toEqual({
      kind: "post",
      id: "2b1c0c1e-1111-4111-8111-111111111111",
    });
    expect(routeFromUrl("gala://place/kape-lumen")).toEqual({ kind: "place", id: "kape-lumen" });
    expect(routeFromUrl("https://gala.example/admin")).toBeNull();
    expect(routeFromUrl("not a url")).toBeNull();
  });

  it("builds directions links and refuses when there's nowhere to go", () => {
    const p = { name: "Kape Lumen", lat: 14.55, lng: 121.01 };
    expect(directionsUrl(p, "apple")).toBe("https://maps.apple.com/?daddr=14.55%2C121.01&q=Kape%20Lumen");
    expect(directionsUrl(p, "google")).toContain("destination=14.55%2C121.01");
    expect(directionsUrl({ name: "x", lat: null, lng: null }, "google")).toBeNull();
  });
});

describe("format", () => {
  it("formats counts without rounding up", () => {
    expect(formatCount(999)).toBe("999");
    expect(formatCount(1000)).toBe("1k");
    expect(formatCount(1290)).toBe("1.2k");
    expect(formatCount(25_400)).toBe("25k");
    expect(formatCount(1_250_000)).toBe("1.2M");
  });

  it("formats relative time", () => {
    const now = new Date("2026-11-10T12:00:00Z");
    expect(formatRelativeTime("2026-11-10T11:59:30Z", now)).toBe("Just now");
    expect(formatRelativeTime("2026-11-10T09:00:00Z", now)).toBe("3h ago");
    expect(formatRelativeTime("2026-11-07T12:00:00Z", now)).toBe("3d ago");
    expect(formatRelativeTime("2026-10-20T12:00:00Z", now)).toBe("3w ago");
  });

  it("makes initials", () => {
    expect(initials("Nina & Paolo")).toBe("NP");
    expect(initials("Bea")).toBe("B");
    expect(initials("the weekend list")).toBe("TL");
  });

  it("labels unverified hours", () => {
    expect(formatHours({ mon: [["08:00", "17:00"]], sun: [] }, false)).toEqual({
      lines: ["Mon  08:00–17:00", "Sun  Closed"],
      label: "Hours (unverified — check before you go)",
    });
    expect(formatHours(null, true)).toBeNull();
  });
});

describe("media", () => {
  it("encodes public URLs", () => {
    expect(publicMediaUrl("http://127.0.0.1:56121/", "post-media", "seed/a b.jpg")).toBe(
      "http://127.0.0.1:56121/storage/v1/object/public/post-media/seed/a%20b.jpg",
    );
  });

  it("builds upload paths that match server validation", () => {
    expect(postMediaPath("u", "p", 2, "AB_c!9")).toBe("u/p/2-abc9.jpg");
  });

  it("fits and clamps", () => {
    expect(fitWithin(4000, 3000, 2048)).toEqual({ width: 2048, height: 1536 });
    expect(fitWithin(800, 600, 2048)).toEqual({ width: 800, height: 600 });
    expect(cardAspectRatio(1000, 3000)).toBeCloseTo(0.62);
    expect(cardAspectRatio(null, null)).toBeCloseTo(0.75);
  });
});

describe("errors", () => {
  it("maps database errors to friendly messages", () => {
    expect(toGalaError({ code: "P0429", message: "You're doing that too often. Try again later." }).message).toMatch(/too often/);
    expect(toGalaError({ code: "42501", message: "permission denied for table posts" }).message).toBe(
      "You don't have permission to do that.",
    );
    expect(toGalaError({ code: "23505", message: 'duplicate key value violates unique constraint "profiles_username_key"' }).message).toBe(
      "That username is taken.",
    );
    expect(toGalaError({ message: "TypeError: Failed to fetch" }).code).toBe("network");
  });
});

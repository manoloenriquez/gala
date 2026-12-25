import { describe, expect, it } from "vitest";
import {
  analyticsEventSchema,
  fieldErrors,
  postDraftSchema,
  profileUpdateSchema,
  searchFiltersSchema,
  tagSchema,
} from "../index";

const media = {
  storagePath: "11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222/0-abc.jpg",
  width: 1200,
  height: 1600,
};

describe("postDraftSchema", () => {
  it("accepts a minimal valid post and dedupes tags", () => {
    const r = postDraftSchema.parse({
      title: "  Quiet coffee in Legazpi ",
      caption: "Great pour-over",
      categoryId: 2,
      tags: ["#coffee", "Coffee", "pour-over"],
      media: [media],
    });
    expect(r.title).toBe("Quiet coffee in Legazpi");
    expect(r.tags).toEqual(["coffee", "pour-over"]);
    expect(r.occasions).toEqual([]);
  });

  it("requires at least one photo and caps at ten", () => {
    expect(postDraftSchema.safeParse({ title: "x", caption: "", categoryId: 1, media: [] }).success).toBe(false);
    const eleven = Array.from({ length: 11 }, () => media);
    expect(postDraftSchema.safeParse({ title: "x", caption: "", categoryId: 1, media: eleven }).success).toBe(false);
  });

  it("rejects media paths outside the uploader's folder layout", () => {
    const bad = { ...media, storagePath: "../../etc/passwd.jpg" };
    expect(postDraftSchema.safeParse({ title: "x", caption: "", categoryId: 1, media: [bad] }).success).toBe(false);
  });

  it("rejects unknown occasions and out-of-range budgets", () => {
    const base = { title: "x", caption: "", categoryId: 1, media: [media] };
    expect(postDraftSchema.safeParse({ ...base, occasions: ["rave"] }).success).toBe(false);
    expect(postDraftSchema.safeParse({ ...base, budget: 5 }).success).toBe(false);
    expect(postDraftSchema.safeParse({ ...base, budget: 2 }).success).toBe(true);
  });
});

describe("tagSchema", () => {
  it("normalises hashes and case, rejects spaces", () => {
    expect(tagSchema.parse("#BGC")).toBe("bgc");
    expect(tagSchema.safeParse("two words").success).toBe(false);
    expect(tagSchema.parse("kapé")).toBe("kapé");
  });
});

describe("profileUpdateSchema", () => {
  it("validates usernames and turns empty bio into null", () => {
    const r = profileUpdateSchema.parse({ username: "Mara_Eats", displayName: "Mara", bio: "  " });
    expect(r.username).toBe("mara_eats");
    expect(r.bio).toBeNull();
    const bad = profileUpdateSchema.safeParse({ username: "no", displayName: "" });
    expect(bad.success).toBe(false);
    if (!bad.success) expect(Object.keys(fieldErrors(bad.error))).toEqual(["username", "displayName"]);
  });
});

describe("searchFiltersSchema", () => {
  it("parses query-string style input and drops invalid values instead of failing", () => {
    const r = searchFiltersSchema.parse({
      q: "matcha",
      category: "cafe",
      tags: "coffee,brunch",
      budget: "2",
      occasion: "nope",
      neighborhood: "BAD SLUG!",
    });
    expect(r).toMatchObject({ q: "matcha", category: "cafe", tags: ["coffee", "brunch"], budget: 2 });
    expect(r.occasion).toBeUndefined();
    expect(r.neighborhood).toBeUndefined();
  });
});

describe("analyticsEventSchema", () => {
  it("only allows known events and small props", () => {
    const anonId = "33333333-3333-4333-8333-333333333333";
    expect(analyticsEventSchema.safeParse({ event: "feed_viewed", platform: "web", anonId }).success).toBe(true);
    expect(analyticsEventSchema.safeParse({ event: "keystroke", platform: "web", anonId }).success).toBe(false);
    const big = Object.fromEntries(Array.from({ length: 13 }, (_, i) => [`k${i}`, i]));
    expect(analyticsEventSchema.safeParse({ event: "feed_viewed", platform: "web", anonId, props: big }).success).toBe(false);
  });
});

describe("collectionSchema", () => {
  it("does not turn the string 'false' into a public collection", async () => {
    const { collectionSchema } = await import("../index");
    expect(collectionSchema.parse({ title: "Dates", isPublic: "false" }).isPublic).toBe(false);
    expect(collectionSchema.parse({ title: "Dates", isPublic: "on" }).isPublic).toBe(true);
    expect(collectionSchema.parse({ title: "Dates" }).isPublic).toBe(false);
    expect(collectionSchema.safeParse({ title: "Dates", isPublic: "yes please" }).success).toBe(false);
  });
});

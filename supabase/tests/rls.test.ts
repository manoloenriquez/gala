/**
 * Database authorization tests against the local Supabase stack (`pnpm db:start`, seeded).
 * Focus: negative cases — what each role must NOT be able to do — plus the happy paths that
 * prove the publishing loop, saves, collections and search work end to end.
 * Re-runnable: mutations use fresh users/posts; seed rows are only read.
 */
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createGalaApi } from "../../packages/core/src";
import { anon, freshUser, service, signIn, TINY_JPEG, uid, ENV, type Client } from "./helpers";

let alex: Client;
let bianca: Client;
let mod: Client;
let alexId: string;
let biancaId: string;

beforeAll(async () => {
  [alex, bianca, mod] = await Promise.all([signIn("alex@gala.test"), signIn("bianca@gala.test"), signIn("mod@gala.test")]);
  [alexId, biancaId] = await Promise.all([uid(alex), uid(bianca)]);
});

// Remove every throwaway account (cascades their posts, saves, collections) and their storage.
afterAll(async () => {
  const admin = service();
  const { data } = await admin.auth.admin.listUsers({ perPage: 1000 });
  for (const u of data.users.filter((u) => u.email?.endsWith("@test.gala.test"))) {
    const folders = (await admin.storage.from("post-media").list(u.id)).data ?? [];
    for (const f of folders) {
      const files = (await admin.storage.from("post-media").list(`${u.id}/${f.name}`)).data ?? [];
      if (files.length) await admin.storage.from("post-media").remove(files.map((x) => `${u.id}/${f.name}/${x.name}`));
    }
    await admin.auth.admin.deleteUser(u.id);
  }
});

async function uploadPhoto(c: Client, owner: string, postId: string, name = "0-test.jpg") {
  const path = `${owner}/${postId}/${name}`;
  const { error } = await c.storage.from("post-media").upload(path, TINY_JPEG, { contentType: "image/jpeg", upsert: true });
  if (error) throw new Error(`upload: ${error.message}`);
  return path;
}

async function createPendingPost(c: Client, owner: string, title = "RLS test post") {
  const postId = randomUUID();
  const path = await uploadPhoto(c, owner, postId);
  const { error } = await c.rpc("upsert_post", {
    p_post_id: postId, p_title: title, p_caption: "test", p_category_id: 2, p_occasions: ["solo"],
    p_budget: 1, p_tags: ["rls-test"], p_place_ids: [], p_media: [{ storage_path: path, width: 1, height: 1 }], p_submit: true,
  });
  if (error) throw new Error(`upsert_post: ${error.message}`);
  return postId;
}

describe("anonymous visitors", () => {
  it("see only published posts", async () => {
    const { data, error } = await anon().from("posts").select("status");
    expect(error).toBeNull();
    expect(data!.length).toBeGreaterThan(20);
    expect(new Set(data!.map((p) => p.status))).toEqual(new Set(["published"]));
  });

  it("cannot read media/tags of unpublished posts", async () => {
    const all = await service().from("posts").select("id").neq("status", "published");
    const ids = all.data!.map((p) => p.id);
    expect(ids.length).toBeGreaterThan(0);
    const { data } = await anon().from("post_media").select("id").in("post_id", ids);
    expect(data).toEqual([]);
  });

  it("cannot read saves, roles, audit log, rate limits or analytics", async () => {
    const a = anon();
    expect((await a.from("post_saves").select("*")).data).toEqual([]);
    expect((await a.from("user_roles").select("*")).error?.code).toBe("42501");
    expect((await a.from("moderation_actions").select("*")).error?.code).toBe("42501");
    expect((await a.from("rate_limit_events").select("*")).error?.code).toBe("42501");
    expect((await a.from("analytics_events").select("*")).error?.code).toBe("42501");
    expect((await a.from("post_reports").select("*")).error?.code).toBe("42501");
  });

  it("cannot read hidden profile columns", async () => {
    const { error } = await anon().from("profiles").select("suspended_at").limit(1);
    expect(error?.code).toBe("42501");
  });

  it("can record an allow-listed analytics event but cannot spoof user_id or invent events", async () => {
    const a = anon();
    expect((await a.from("analytics_events").insert({ event: "feed_viewed", platform: "web", anon_id: randomUUID() })).error).toBeNull();
    expect((await a.from("analytics_events").insert({ event: "keystroke", platform: "web", anon_id: randomUUID() })).error?.code).toBe("23514");
    expect((await a.from("analytics_events").insert({ event: "feed_viewed", platform: "web", anon_id: randomUUID(), user_id: alexId } as never)).error?.code).toBe("42501");
    const big = { blob: "x".repeat(3000) };
    expect((await a.from("analytics_events").insert({ event: "feed_viewed", platform: "web", anon_id: randomUUID(), props: big })).error?.code).toBe("23514");
  });

  it("cannot save, post, or call moderation RPCs", async () => {
    const a = anon();
    const post = (await a.from("posts").select("id").limit(1)).data![0]!;
    expect((await a.from("post_saves").insert({ post_id: post.id })).error).not.toBeNull();
    expect((await a.rpc("moderate_post", { p_post_id: post.id, p_decision: "remove", p_reason: "x" })).error?.code).toBe("42501");
    expect((await a.rpc("delete_my_account")).error?.code).toBe("42501");
    const up = await a.rpc("upsert_post", {
      p_post_id: randomUUID(), p_title: "x", p_caption: "", p_category_id: 1, p_occasions: [], p_budget: 1,
      p_tags: [], p_place_ids: [], p_media: [], p_submit: true,
    });
    expect(up.error?.code).toBe("42501");
  });

  it("see public collections but never private ones", async () => {
    const a = anon();
    const { data } = await a.from("collections").select("title, is_public");
    expect(data!.every((c) => c.is_public)).toBe(true);
    const priv = await service().from("collections").select("id").eq("is_public", false).limit(1);
    const privateId = priv.data![0]!.id;
    expect((await a.from("collections").select("id").eq("id", privateId)).data).toEqual([]);
    expect((await a.from("collection_items").select("post_id").eq("collection_id", privateId)).data).toEqual([]);
  });

  it("cannot write to storage", async () => {
    const { error } = await anon().storage.from("post-media").upload(`${alexId}/x/0-a.jpg`, TINY_JPEG, { contentType: "image/jpeg" });
    expect(error).not.toBeNull();
  });
});

describe("authors", () => {
  it("see their own drafts and pending posts but not other people's", async () => {
    const mine = await alex.from("posts").select("status, author_id").neq("status", "published");
    expect(mine.data!.length).toBeGreaterThan(0);
    expect(mine.data!.every((p) => p.author_id === alexId)).toBe(true);
    const theirs = await alex.from("posts").select("id").eq("author_id", biancaId).neq("status", "published");
    expect(theirs.data).toEqual([]);
  });

  it("cannot update posts directly (no self-publishing)", async () => {
    const own = (await alex.from("posts").select("id").eq("author_id", alexId).eq("status", "pending").limit(1)).data![0]!;
    const res = await alex.from("posts").update({ status: "published" }).eq("id", own.id);
    expect(res.error?.code).toBe("42501");
    const check = await service().from("posts").select("status").eq("id", own.id).single();
    expect(check.data!.status).toBe("pending");
  });

  it("cannot delete someone else's post", async () => {
    const victim = (await service().from("posts").select("id").eq("author_id", biancaId).limit(1)).data![0]!;
    await alex.from("posts").delete().eq("id", victim.id);
    expect((await service().from("posts").select("id").eq("id", victim.id)).data).toHaveLength(1);
  });

  it("cannot moderate", async () => {
    const pending = (await alex.from("posts").select("id").eq("author_id", alexId).eq("status", "pending").limit(1)).data![0]!;
    const res = await alex.rpc("moderate_post", { p_post_id: pending.id, p_decision: "publish" });
    expect(res.error?.code).toBe("42501");
  });

  it("cannot attach media from another user's folder or media that was never uploaded", async () => {
    const postId = randomUUID();
    const biancaPath = await uploadPhoto(bianca, biancaId, postId);
    const base = { p_post_id: postId, p_title: "x", p_caption: "", p_category_id: 2, p_occasions: [], p_budget: 1, p_tags: [], p_place_ids: [], p_submit: false };
    const stolen = await alex.rpc("upsert_post", { ...base, p_media: [{ storage_path: biancaPath, width: 1, height: 1 }] });
    expect(stolen.error?.code).toBe("42501");
    const ghost = await alex.rpc("upsert_post", { ...base, p_media: [{ storage_path: `${alexId}/${postId}/0-nothere.jpg`, width: 1, height: 1 }] });
    expect(ghost.error?.message).toMatch(/upload not found/i);
  });

  it("cannot upload into another user's storage folder", async () => {
    const { error } = await alex.storage.from("post-media").upload(`${biancaId}/${randomUUID()}/0-x.jpg`, TINY_JPEG, { contentType: "image/jpeg" });
    expect(error).not.toBeNull();
  });

  it("storage rejects non-image uploads", async () => {
    const { error } = await alex.storage.from("post-media").upload(`${alexId}/${randomUUID()}/0-x.html`, Buffer.from("<script>"), { contentType: "text/html" });
    expect(error).not.toBeNull();
  });

  it("cannot hijack another author's post id through upsert_post", async () => {
    const theirs = (await service().from("posts").select("id").eq("author_id", biancaId).eq("status", "pending").limit(1)).data![0]!;
    const path = await uploadPhoto(alex, alexId, theirs.id);
    const res = await alex.rpc("upsert_post", {
      p_post_id: theirs.id, p_title: "mine now", p_caption: "", p_category_id: 2, p_occasions: [], p_budget: 1,
      p_tags: [], p_place_ids: [], p_media: [{ storage_path: path, width: 1, height: 1 }], p_submit: true,
    });
    expect(res.error?.code).toBe("42501");
  });

  it("cannot change trusted profile fields or other people's profiles", async () => {
    expect((await alex.from("profiles").update({ is_sample: true } as never).eq("id", alexId)).error?.code).toBe("42501");
    expect((await alex.from("profiles").update({ suspended_at: null } as never).eq("id", alexId)).error?.code).toBe("42501");
    await alex.from("profiles").update({ bio: "hacked" }).eq("id", biancaId);
    expect((await service().from("profiles").select("bio").eq("id", biancaId).single()).data!.bio).not.toBe("hacked");
    const avatar = await alex.from("profiles").update({ avatar_path: `${biancaId}/avatar.jpg` }).eq("id", alexId);
    expect(avatar.error?.code).toBe("42501");
  });

  it("cannot create places or grant themselves a role", async () => {
    expect((await alex.from("places").insert({ slug: "fake", name: "Fake" })).error?.code).toBe("42501");
    expect((await alex.from("user_roles").insert({ user_id: alexId, role: "admin" })).error?.code).toBe("42501");
  });
});

describe("publishing loop", () => {
  it("submitted posts are pending, invisible to others, and published only by a moderator", async () => {
    const { client, id } = await freshUser("author");
    const postId = await createPendingPost(client, id, "Fresh pending post");

    expect((await anon().from("posts").select("id").eq("id", postId)).data).toEqual([]);
    expect((await bianca.from("posts").select("id").eq("id", postId)).data).toEqual([]);
    expect((await mod.from("posts").select("status").eq("id", postId).single()).data!.status).toBe("pending");

    // Reject needs a reason; the author can see it.
    expect((await mod.rpc("moderate_post", { p_post_id: postId, p_decision: "reject" })).error?.code).toBe("22023");
    expect((await mod.rpc("moderate_post", { p_post_id: postId, p_decision: "reject", p_reason: "Blurry photos" })).error).toBeNull();
    const rejected = await client.from("posts").select("status, rejection_reason").eq("id", postId).single();
    expect(rejected.data).toEqual({ status: "rejected", rejection_reason: "Blurry photos" });

    // Author edits and resubmits (same id = idempotent), moderator publishes.
    const path = await uploadPhoto(client, id, postId, "1-new.jpg");
    const resubmit = await client.rpc("upsert_post", {
      p_post_id: postId, p_title: "Fresh pending post v2", p_caption: "better", p_category_id: 2, p_occasions: [], p_budget: 2,
      p_tags: ["rls-test"], p_place_ids: [], p_media: [{ storage_path: path, width: 1, height: 1 }], p_submit: true,
    });
    expect(resubmit.error).toBeNull();
    expect((await mod.rpc("moderate_post", { p_post_id: postId, p_decision: "publish" })).data).toBe("published");
    expect((await anon().from("posts").select("title").eq("id", postId).single()).data!.title).toBe("Fresh pending post v2");

    // Published posts can't be edited by the author.
    const edit = await client.rpc("upsert_post", {
      p_post_id: postId, p_title: "sneaky edit", p_caption: "", p_category_id: 2, p_occasions: [], p_budget: 2,
      p_tags: [], p_place_ids: [], p_media: [{ storage_path: path, width: 1, height: 1 }], p_submit: true,
    });
    expect(edit.error?.code).toBe("42501");

    // Audit trail exists and is moderator-only.
    const log = await mod.from("moderation_actions").select("action").eq("target_id", postId);
    expect(log.data!.map((l) => l.action).sort()).toEqual(["post_published", "post_rejected"]);
    expect((await client.from("moderation_actions").select("id").eq("target_id", postId)).data).toEqual([]);
  });

  it("published photos can't be overwritten or deleted through Storage, until the post is deleted", async () => {
    const { client, id } = await freshUser("lockedmedia");
    const postId = await createPendingPost(client, id, "Locked media post");
    const path = `${id}/${postId}/0-test.jpg`;
    await mod.rpc("moderate_post", { p_post_id: postId, p_decision: "publish" });

    await client.storage.from("post-media").upload(path, Buffer.from("not the original"), { contentType: "image/jpeg", upsert: true });
    await client.storage.from("post-media").remove([path]);
    const { data: blob } = await service().storage.from("post-media").download(path);
    expect(Buffer.from(await blob!.arrayBuffer()).equals(TINY_JPEG)).toBe(true);

    // Deleting the post unlocks its files for the author.
    expect((await client.from("posts").delete().eq("id", postId)).error).toBeNull();
    expect((await client.storage.from("post-media").remove([path])).error).toBeNull();
    expect((await service().storage.from("post-media").list(`${id}/${postId}`)).data).toEqual([]);
  });

  it("reports: no self-reports, no duplicates, removal hides the post", async () => {
    const { client: author, id: authorId } = await freshUser("reported");
    const postId = await createPendingPost(author, authorId, "Will be reported");
    await mod.rpc("moderate_post", { p_post_id: postId, p_decision: "publish" });

    expect((await author.from("post_reports").insert({ post_id: postId, reason: "spam" })).error).not.toBeNull();
    const { client: reporter } = await freshUser("reporter");
    expect((await reporter.from("post_reports").insert({ post_id: postId, reason: "spam" })).error).toBeNull();
    expect((await reporter.from("post_reports").insert({ post_id: postId, reason: "other" })).error?.code).toBe("23505");
    // A reporter can't spoof reporter_id.
    expect((await bianca.from("post_reports").insert({ post_id: postId, reason: "spam", reporter_id: alexId } as never)).error?.code).toBe("42501");

    const report = (await mod.from("post_reports").select("id").eq("post_id", postId).single()).data!;
    expect((await reporter.rpc("resolve_report", { p_report_id: report.id, p_resolution: "actioned", p_remove_post: true })).error?.code).toBe("42501");
    expect((await mod.rpc("resolve_report", { p_report_id: report.id, p_resolution: "actioned", p_note: "spam", p_remove_post: true })).error).toBeNull();
    expect((await anon().from("posts").select("id").eq("id", postId)).data).toEqual([]);
    expect((await author.from("posts").select("status").eq("id", postId).single()).data!.status).toBe("removed");
  });

  it("suspended users can't save, collect or post; moderators can't suspend themselves", async () => {
    const { client, id } = await freshUser("suspendme");
    const modId = await uid(mod);
    expect((await mod.rpc("set_user_suspended", { p_user_id: modId, p_suspended: true, p_reason: "x" })).error).not.toBeNull();
    expect((await alex.rpc("set_user_suspended", { p_user_id: id, p_suspended: true, p_reason: "x" })).error?.code).toBe("42501");
    expect((await mod.rpc("set_user_suspended", { p_user_id: id, p_suspended: true, p_reason: "spam" })).error).toBeNull();

    const published = (await anon().from("posts").select("id").limit(1)).data![0]!;
    expect((await client.from("post_saves").insert({ post_id: published.id })).error).not.toBeNull();
    expect((await client.from("collections").insert({ title: "x" })).error).not.toBeNull();
    const postId = randomUUID();
    const up = await client.storage.from("post-media").upload(`${id}/${postId}/0-a.jpg`, TINY_JPEG, { contentType: "image/jpeg" });
    expect(up.error).not.toBeNull();

    await mod.rpc("set_user_suspended", { p_user_id: id, p_suspended: false });
    expect((await client.from("post_saves").insert({ post_id: published.id })).error).toBeNull();
  });
});

describe("saves and collections", () => {
  it("save counts track real saves; users can only save published posts as themselves", async () => {
    const { client } = await freshUser("saver");
    const post = (await anon().from("posts").select("id, save_count").order("published_at", { ascending: false }).limit(1)).data![0]!;
    expect((await client.from("post_saves").insert({ post_id: post.id })).error).toBeNull();
    expect((await anon().from("posts").select("save_count").eq("id", post.id).single()).data!.save_count).toBe(post.save_count + 1);
    expect((await client.from("post_saves").insert({ post_id: post.id, user_id: alexId } as never)).error?.code).toBe("42501");
    await client.from("post_saves").delete().eq("post_id", post.id);
    expect((await anon().from("posts").select("save_count").eq("id", post.id).single()).data!.save_count).toBe(post.save_count);

    const pending = (await service().from("posts").select("id").eq("status", "pending").limit(1)).data![0]!;
    expect((await client.from("post_saves").insert({ post_id: pending.id })).error).not.toBeNull();
  });

  it("collections: owners manage items; others can't add to or read private collections", async () => {
    const { client } = await freshUser("collector");
    const api = createGalaApi(client, ENV.url);
    const id = await api.createCollection({ title: "Private picks", description: null, isPublic: false });
    const post = (await anon().from("posts").select("id").limit(1)).data![0]!;
    await api.setInCollection(id, post.id, true);
    expect((await api.collection(id))!.posts).toHaveLength(1);

    expect(await createGalaApi(anon(), ENV.url).collection(id)).toBeNull();
    expect((await bianca.from("collection_items").insert({ collection_id: id, post_id: post.id })).error).not.toBeNull();
    await bianca.from("collections").update({ title: "pwned" }).eq("id", id);
    await bianca.from("collections").delete().eq("id", id);
    expect((await api.collection(id))!.title).toBe("Private picks");

    // Owner can't add an unpublished post, even their own.
    const pending = (await service().from("posts").select("id").eq("status", "pending").limit(1)).data![0]!;
    expect((await client.from("collection_items").insert({ collection_id: id, post_id: pending.id })).error).not.toBeNull();

    await api.updateCollection(id, { title: "Shared picks", description: null, isPublic: true });
    expect((await createGalaApi(anon(), ENV.url).collection(id))!.posts).toHaveLength(1);
    await api.setInCollection(id, post.id, false);
    expect((await api.collection(id))!.posts).toHaveLength(0);
  });

  it("rate limits collection creation", async () => {
    const { client } = await freshUser("spammer");
    const results = [];
    for (let i = 0; i < 31; i++) results.push(await client.from("collections").insert({ title: `c${i}` }));
    expect(results.slice(0, 30).every((r) => r.error === null)).toBe(true);
    expect(results[30]!.error?.code).toBe("P0429");
  });
});

describe("search and discovery", () => {
  const api = () => createGalaApi(anon(), ENV.url);

  it("finds posts by text, place name and tag", async () => {
    expect((await api().searchPosts({ q: "sisig" })).items[0]!.title).toBe("Sisig that actually sizzles");
    const byPlace = await api().searchPosts({ q: "Kape Lumen" });
    expect(byPlace.items.some((p) => p.place?.slug === "kape-lumen")).toBe(true);
    const byTag = await api().searchPosts({ tags: ["rainy-day"] });
    expect(byTag.items.length).toBeGreaterThanOrEqual(3);
    expect((await api().searchPosts({ q: "matc" })).items.length).toBeGreaterThan(0); // prefix match
  });

  it("combines category, neighborhood, occasion and budget filters", async () => {
    const r = await api().searchPosts({ neighborhood: "bgc", occasion: "date-night", budget: 2 });
    expect(r.items.length).toBeGreaterThan(0);
    for (const p of r.items) {
      expect(p.occasions).toContain("date-night");
      expect(p.budget).toBeLessThanOrEqual(2);
    }
    const cafes = await api().searchPosts({ category: "cafes" });
    expect(cafes.items.every((p) => p.category.slug === "cafes")).toBe(true);
    const all = await api().searchPosts({ tags: ["coffee", "pour-over"] });
    expect(all.items.map((p) => p.title)).toEqual(["The quiet corner table at Kape Lumen"]);
  });

  it("filters by distance with PostGIS", async () => {
    const origin = { lat: 14.5571, lng: 121.0244 }; // Ayala Triangle Gardens
    const near = await api().searchPosts({ ...origin, radius: 300 });
    expect(near.items.length).toBeGreaterThan(0);
    // Independently compute which places are within 300 m (haversine) and check every result links one.
    const places = (await anon().from("places").select("id, lat, lng")).data!;
    const R = 6371000, rad = (d: number) => (d * Math.PI) / 180;
    const within = new Set(
      places
        .filter((p) => {
          const dLat = rad(p.lat! - origin.lat), dLng = rad(p.lng! - origin.lng);
          const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(origin.lat)) * Math.cos(rad(p.lat!)) * Math.sin(dLng / 2) ** 2;
          return 2 * R * Math.asin(Math.sqrt(a)) <= 300;
        })
        .map((p) => p.id),
    );
    const links = (await anon().from("post_places").select("post_id, place_id").in("post_id", near.items.map((p) => p.id))).data!;
    for (const post of near.items) expect(links.some((l) => l.post_id === post.id && within.has(l.place_id))).toBe(true);
    // Out-of-range radii are clamped server-side (100 m – 10 km), never unbounded.
    const tiny = await api().searchPosts({ lat: 0, lng: 0, radius: 100 });
    expect(tiny.items).toEqual([]);
  });

  it("paginates without duplicates", async () => {
    const a = await api().searchPosts({}, { limit: 10, offset: 0 });
    const b = await api().searchPosts({}, { limit: 10, offset: 10 });
    expect(a.nextOffset).toBe(10);
    const ids = new Set([...a.items, ...b.items].map((p) => p.id));
    expect(ids.size).toBe(a.items.length + b.items.length);
  });

  it("never returns unpublished posts, even to their author", async () => {
    const r = await createGalaApi(alex, ENV.url).searchPosts({ q: "Weekday lunch" });
    expect(r.items).toEqual([]);
  });
});

describe("account deletion", () => {
  it("removes the account, profile, content and storage; keeps anonymised reports", async () => {
    const { client, id, email } = await freshUser("leaver");
    const api = createGalaApi(client, ENV.url);
    const postId = await createPendingPost(client, id, "Leaving soon");
    await api.createCollection({ title: "Mine", description: null, isPublic: true });
    const target = (await anon().from("posts").select("id").limit(1)).data![0]!;
    await client.from("post_reports").insert({ post_id: target.id, reason: "other", details: "deletion test" });

    await api.deleteAccount();

    expect((await service().from("profiles").select("id").eq("id", id)).data).toEqual([]);
    expect((await service().from("posts").select("id").eq("id", postId)).data).toEqual([]);
    expect((await service().from("collections").select("id").eq("owner_id", id)).data).toEqual([]);
    const objects = await service().storage.from("post-media").list(`${id}/${postId}`);
    expect(objects.data ?? []).toEqual([]);
    const kept = await service().from("post_reports").select("reporter_id").eq("details", "deletion test");
    expect(kept.data!.at(-1)!.reporter_id).toBeNull();
    const again = await anon().auth.signInWithPassword({ email, password: "gala-dev-password" });
    expect(again.error).not.toBeNull();
  });
});

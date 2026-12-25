import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, RpcReturn } from "@gala/database";
import {
  PAGE_SIZE,
  type AnalyticsEvent,
  type PostDraft,
  type SearchFilters,
} from "@gala/validation";
import { publicMediaUrl } from "./media";
import type {
  Author,
  Category,
  CollectionDetail,
  CollectionSummary,
  MediaImage,
  ModerationLogEntry,
  ModerationPost,
  ModerationReport,
  ModerationSuggestion,
  MyPost,
  Neighborhood,
  PlaceDetail,
  PlaceSummary,
  PostCard,
  PostDetail,
  Profile,
} from "./types";
import type { PostStatus } from "@gala/validation";

export type GalaClient = SupabaseClient<Database>;

/** Error carrying a user-presentable message plus the Postgres/PostgREST code. */
export class GalaError extends Error {
  constructor(
    message: string,
    public readonly code?: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "GalaError";
  }
}

const FRIENDLY: Record<string, string> = {
  "42501": "You don't have permission to do that.",
  P0429: "You're doing that too often. Try again in a bit.",
  "23505": "That already exists.",
  PGRST116: "We couldn't find that.",
  "22023": "Some details need another look.",
};

/** Map a Supabase/PostgREST error into something a person can act on. */
export function toGalaError(err: unknown): GalaError {
  if (err instanceof GalaError) return err;
  const e = err as { message?: string; code?: string; status?: number; hint?: string } | null;
  const code = e?.code;
  // Our RPCs raise human-readable messages with these codes; surface them as-is.
  if (code && ["P0429", "22023", "P0002"].includes(code) && e?.message) return new GalaError(e.message, code);
  if (code === "42501" && e?.message && !e.message.startsWith("permission denied") && !e.message.includes("row-level security"))
    return new GalaError(e.message, code);
  if (code === "23505" && e?.message?.includes("username")) return new GalaError("That username is taken.", code);
  if (e?.message && /fetch|network/i.test(e.message)) return new GalaError("You seem to be offline. Check your connection and try again.", "network");
  return new GalaError((code && FRIENDLY[code]) || "Something went wrong. Please try again.", code, e?.status);
}

function check<T>(res: { data: T; error: unknown }): NonNullable<T> | (T extends null ? never : T) {
  if (res.error) throw toGalaError(res.error);
  return res.data as NonNullable<T>;
}

/** Like check() but for list endpoints: null → []. */
function list<T>(res: { data: T[] | null; error: unknown }): T[] {
  if (res.error) throw toGalaError(res.error);
  return res.data ?? [];
}

const PROFILE_COLUMNS = "id, username, display_name, bio, avatar_path, is_sample, created_at";
const PLACE_COLUMNS =
  "id, slug, name, address, lat, lng, is_sample, neighborhood:neighborhoods(slug, name), category:categories(slug, name)";
const CARD_COLUMNS = `id, title, caption, published_at, save_count, is_sample, budget, occasions,
  category:categories(slug, name),
  author:profiles!posts_author_id_fkey(id, username, display_name, avatar_path, is_sample),
  media:post_media(storage_path, width, height, dominant_color, position),
  places:post_places(position, place:places(name, slug, neighborhood:neighborhoods(name)))`;

type RawProfile = {
  id: string;
  username: string;
  display_name: string;
  bio?: string | null;
  avatar_path: string | null;
  is_sample: boolean;
  created_at?: string;
};
type RawPlace = {
  id: string;
  slug: string;
  name: string;
  address: string | null;
  lat: number | null;
  lng: number | null;
  is_sample: boolean;
  neighborhood: { slug: string; name: string } | null;
  category: { slug: string; name: string } | null;
};
type RawMedia = { storage_path: string; width: number; height: number; dominant_color: string | null; position: number };
type RawCard = {
  id: string;
  title: string;
  caption: string;
  published_at: string | null;
  save_count: number;
  is_sample: boolean;
  budget: number | null;
  occasions: string[];
  category: { slug: string; name: string };
  author: RawProfile;
  media: RawMedia[];
  places: { position: number; place: { name: string; slug: string; neighborhood: { name: string } | null } | null }[];
};

export function createGalaApi(client: GalaClient, supabaseUrl: string) {
  const mediaUrl = (path: string) => publicMediaUrl(supabaseUrl, "post-media", path);
  const avatarUrl = (path: string | null | undefined) => (path ? publicMediaUrl(supabaseUrl, "avatars", path) : null);

  const toAuthor = (p: RawProfile): Author => ({
    id: p.id,
    username: p.username,
    displayName: p.display_name,
    avatarUrl: avatarUrl(p.avatar_path),
    isSample: p.is_sample,
  });
  const toProfile = (p: RawProfile): Profile => ({
    ...toAuthor(p),
    bio: p.bio ?? null,
    avatarPath: p.avatar_path,
    createdAt: p.created_at ?? "",
  });
  const toImage = (m: RawMedia | undefined | null): MediaImage | null =>
    m ? { url: mediaUrl(m.storage_path), width: m.width, height: m.height, color: m.dominant_color } : null;
  const toPlace = (p: RawPlace): PlaceSummary => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    address: p.address,
    lat: p.lat,
    lng: p.lng,
    isSample: p.is_sample,
    neighborhood: p.neighborhood,
    category: p.category,
  });

  function cardFromRpc(r: RpcReturn<"search_posts">[number]): PostCard {
    return {
      id: r.id,
      title: r.title,
      excerpt: r.excerpt,
      category: { slug: r.category_slug, name: r.category_name },
      publishedAt: r.published_at,
      saveCount: r.save_count,
      isSample: r.is_sample,
      author: {
        id: r.author_id,
        username: r.author_username,
        displayName: r.author_display_name,
        avatarUrl: avatarUrl(r.author_avatar_path),
        isSample: r.is_sample,
      },
      cover: r.cover_path
        ? { url: mediaUrl(r.cover_path), width: r.cover_width, height: r.cover_height, color: r.cover_color }
        : null,
      mediaCount: r.media_count,
      place: r.place_slug ? { name: r.place_name, slug: r.place_slug, neighborhood: r.neighborhood_name } : null,
      budget: r.budget,
      occasions: r.occasions ?? [],
      viewerSaved: r.viewer_saved,
    };
  }

  function cardFromRow(r: RawCard, viewerSaved = false): PostCard {
    const media = [...(r.media ?? [])].sort((a, b) => a.position - b.position);
    const first = [...(r.places ?? [])].sort((a, b) => a.position - b.position)[0]?.place ?? null;
    return {
      id: r.id,
      title: r.title,
      excerpt: r.caption.slice(0, 160),
      category: r.category,
      publishedAt: r.published_at,
      saveCount: r.save_count,
      isSample: r.is_sample,
      author: toAuthor(r.author),
      cover: toImage(media[0]),
      mediaCount: media.length,
      place: first ? { name: first.name, slug: first.slug, neighborhood: first.neighborhood?.name ?? null } : null,
      budget: r.budget,
      occasions: r.occasions,
      viewerSaved,
    };
  }

  async function currentUserId(): Promise<string | null> {
    const { data } = await client.auth.getUser();
    return data.user?.id ?? null;
  }

  async function requireUserId(): Promise<string> {
    const id = await currentUserId();
    if (!id) throw new GalaError("Sign in to continue.", "auth");
    return id;
  }

  return {
    mediaUrl,
    avatarUrl,

    // ------------------------------------------------------------------ reference data
    async categories(): Promise<Category[]> {
      return list(
        await client.from("categories").select("id, slug, name, description").eq("is_active", true).order("sort_order"),
      );
    },

    async neighborhoods(): Promise<Neighborhood[]> {
      return list(await client.from("neighborhoods").select("id, slug, name, city").order("sort_order"));
    },

    // ------------------------------------------------------------------ discovery
    /** Feed + search share one ranked RPC so ordering is identical on every platform. */
    async searchPosts(
      filters: SearchFilters,
      page: { offset?: number; limit?: number; author?: string; place?: string } = {},
    ): Promise<{ items: PostCard[]; nextOffset: number | null }> {
      const limit = page.limit ?? PAGE_SIZE;
      const offset = page.offset ?? 0;
      const data = check(
        await client.rpc("search_posts", {
          p_q: filters.q ?? undefined,
          p_category: filters.category ?? undefined,
          p_neighborhood: filters.neighborhood ?? undefined,
          p_tags: filters.tags?.length ? filters.tags : undefined,
          p_occasion: filters.occasion ?? undefined,
          p_budget: filters.budget ?? undefined,
          p_lat: filters.lat ?? undefined,
          p_lng: filters.lng ?? undefined,
          p_radius: filters.radius ?? undefined,
          p_sort: filters.sort ?? "top",
          p_author: page.author,
          p_place: page.place,
          p_limit: limit,
          p_offset: offset,
        }),
      );
      const items = (data ?? []).map(cardFromRpc);
      return { items, nextOffset: items.length === limit ? offset + limit : null };
    },

    async post(id: string): Promise<PostDetail | null> {
      if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
      const res = await client
        .from("posts")
        .select(
          `id, title, caption, status, rejection_reason, occasions, budget, published_at, created_at, save_count, is_sample,
           category:categories(id, slug, name),
           author:profiles!posts_author_id_fkey(${PROFILE_COLUMNS}),
           media:post_media(id, storage_path, width, height, alt_text, credit, dominant_color, position),
           places:post_places(position, place:places(${PLACE_COLUMNS})),
           tags:post_tags(tag:tags(slug))`,
        )
        .eq("id", id)
        .maybeSingle();
      const row = check(res) as unknown as
        | (Omit<RawCard, "media" | "places" | "category"> & {
            status: PostStatus;
            rejection_reason: string | null;
            created_at: string;
            category: { id: number; slug: string; name: string };
            media: (RawMedia & { id: string; alt_text: string | null; credit: string | null })[];
            places: { position: number; place: RawPlace | null }[];
            tags: { tag: { slug: string } | null }[];
          })
        | null;
      if (!row) return null;
      const uid = await currentUserId();
      let viewerSaved = false;
      if (uid) {
        const s = await client.from("post_saves").select("post_id").eq("post_id", id).eq("user_id", uid).maybeSingle();
        viewerSaved = Boolean(s.data);
      }
      return {
        id: row.id,
        title: row.title,
        caption: row.caption,
        status: row.status,
        rejectionReason: row.rejection_reason,
        category: row.category,
        occasions: row.occasions,
        budget: row.budget,
        publishedAt: row.published_at,
        createdAt: row.created_at,
        saveCount: row.save_count,
        isSample: row.is_sample,
        author: toAuthor(row.author),
        media: [...row.media]
          .sort((a, b) => a.position - b.position)
          .map((m) => ({
            id: m.id,
            storagePath: m.storage_path,
            url: mediaUrl(m.storage_path),
            width: m.width,
            height: m.height,
            color: m.dominant_color,
            altText: m.alt_text,
            credit: m.credit,
          })),
        places: [...row.places]
          .sort((a, b) => a.position - b.position)
          .flatMap((pp) => (pp.place ? [toPlace(pp.place)] : [])),
        tags: row.tags.flatMap((t) => (t.tag ? [t.tag.slug] : [])),
        viewerSaved,
      };
    },

    async place(slug: string): Promise<PlaceDetail | null> {
      const res = await client
        .from("places")
        .select(
          `${PLACE_COLUMNS}, description, price_level, price_note, price_verified, hours, hours_note, hours_verified, website_url, reservation_url`,
        )
        .eq("slug", slug)
        .maybeSingle();
      const row = check(res) as unknown as
        | (RawPlace & {
            description: string | null;
            price_level: number | null;
            price_note: string | null;
            price_verified: boolean;
            hours: unknown;
            hours_note: string | null;
            hours_verified: boolean;
            website_url: string | null;
            reservation_url: string | null;
          })
        | null;
      if (!row) return null;
      const uid = await currentUserId();
      let viewerSaved = false;
      if (uid) {
        const s = await client.from("place_saves").select("place_id").eq("place_id", row.id).eq("user_id", uid).maybeSingle();
        viewerSaved = Boolean(s.data);
      }
      return {
        ...toPlace(row),
        description: row.description,
        priceLevel: row.price_level,
        priceNote: row.price_note,
        priceVerified: row.price_verified,
        hours: row.hours,
        hoursNote: row.hours_note,
        hoursVerified: row.hours_verified,
        websiteUrl: row.website_url,
        reservationUrl: row.reservation_url,
        viewerSaved,
      };
    },

    async searchPlaces(q: string, limit = 8) {
      const data = check(await client.rpc("search_places", { p_q: q, p_limit: limit }));
      return (data ?? []).map((p) => ({
        id: p.id,
        slug: p.slug,
        name: p.name,
        neighborhood: p.neighborhood_name,
        category: p.category_name,
        isSample: p.is_sample,
      }));
    },

    async popularTags(limit = 12): Promise<string[]> {
      // Small catalogue: count client-side from the public join table.
      const data = check(await client.from("post_tags").select("tag:tags(slug)").limit(500)) as unknown as {
        tag: { slug: string } | null;
      }[];
      const counts = new Map<string, number>();
      for (const r of data) if (r.tag) counts.set(r.tag.slug, (counts.get(r.tag.slug) ?? 0) + 1);
      return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([t]) => t);
    },

    // ------------------------------------------------------------------ profiles
    async profileByUsername(username: string): Promise<Profile | null> {
      const row = check(
        await client.from("profiles").select(PROFILE_COLUMNS).eq("username", username.toLowerCase()).maybeSingle(),
      );
      return row ? toProfile(row as RawProfile) : null;
    },

    async profileById(id: string): Promise<Profile | null> {
      const row = check(await client.from("profiles").select(PROFILE_COLUMNS).eq("id", id).maybeSingle());
      return row ? toProfile(row as RawProfile) : null;
    },

    async accountStatus(): Promise<{ isModerator: boolean; suspendedAt: string | null }> {
      const data = check(await client.rpc("my_account_status"));
      const row = data?.[0];
      return { isModerator: Boolean(row?.is_moderator), suspendedAt: row?.suspended_at ?? null };
    },

    async updateProfile(input: { username: string; displayName: string; bio: string | null; avatarPath?: string | null }) {
      const uid = await requireUserId();
      const patch: Database["public"]["Tables"]["profiles"]["Update"] = {
        username: input.username,
        display_name: input.displayName,
        bio: input.bio,
      };
      if (input.avatarPath !== undefined) patch.avatar_path = input.avatarPath;
      check(await client.from("profiles").update(patch).eq("id", uid));
    },

    async uploadAvatar(path: string, body: ArrayBuffer | Blob) {
      check(await client.storage.from("avatars").upload(path, body, { contentType: "image/jpeg", upsert: true }));
      return path;
    },

    /**
     * Deletes the account (cascading profile, posts, saves, collections), then the caller's files.
     * Files go last: published-post photos are locked in Storage until their post row is gone.
     * The JWT stays valid for its remaining lifetime, which is what authorises the cleanup.
     */
    async deleteAccount() {
      const uid = await requireUserId();
      const listAll = async (bucket: "post-media" | "avatars", prefix: string) => {
        const entries: { name: string; id: string | null }[] = [];
        for (let offset = 0; ; offset += 1000) {
          const page = check(await client.storage.from(bucket).list(prefix, { limit: 1000, offset }));
          entries.push(...(page ?? []));
          if (!page || page.length < 1000) break;
        }
        return entries;
      };
      const files: Record<"post-media" | "avatars", string[]> = { "post-media": [], avatars: [] };
      for (const bucket of ["post-media", "avatars"] as const) {
        for (const entry of await listAll(bucket, uid)) {
          if (entry.id) files[bucket].push(`${uid}/${entry.name}`);
          else for (const f of await listAll(bucket, `${uid}/${entry.name}`)) files[bucket].push(`${uid}/${entry.name}/${f.name}`);
        }
      }
      check(await client.rpc("delete_my_account"));
      for (const bucket of ["post-media", "avatars"] as const) {
        const paths = files[bucket];
        for (let i = 0; i < paths.length; i += 100) {
          // Best effort: the account is already gone; leftovers are swept by the orphan cleanup job.
          await client.storage.from(bucket).remove(paths.slice(i, i + 100));
        }
      }
    },

    // ------------------------------------------------------------------ saves
    async setPostSaved(postId: string, saved: boolean) {
      const uid = await requireUserId();
      if (saved) {
        const res = await client.from("post_saves").insert({ post_id: postId });
        if (res.error && res.error.code !== "23505") throw toGalaError(res.error);
      } else {
        check(await client.from("post_saves").delete().eq("post_id", postId).eq("user_id", uid));
      }
    },

    async setPlaceSaved(placeId: string, saved: boolean) {
      const uid = await requireUserId();
      if (saved) {
        const res = await client.from("place_saves").insert({ place_id: placeId });
        if (res.error && res.error.code !== "23505") throw toGalaError(res.error);
      } else {
        check(await client.from("place_saves").delete().eq("place_id", placeId).eq("user_id", uid));
      }
    },

    async savedPosts(limit = 60): Promise<PostCard[]> {
      const uid = await requireUserId();
      const data = check(
        await client
          .from("post_saves")
          .select(`created_at, post:posts(${CARD_COLUMNS})`)
          .eq("user_id", uid)
          .order("created_at", { ascending: false })
          .limit(limit),
      ) as unknown as { post: RawCard | null }[];
      return data.flatMap((r) => (r.post ? [cardFromRow(r.post, true)] : []));
    },

    async savedPlaces(): Promise<PlaceSummary[]> {
      const uid = await requireUserId();
      const data = check(
        await client
          .from("place_saves")
          .select(`created_at, place:places(${PLACE_COLUMNS})`)
          .eq("user_id", uid)
          .order("created_at", { ascending: false }),
      ) as unknown as { place: RawPlace | null }[];
      return data.flatMap((r) => (r.place ? [toPlace(r.place)] : []));
    },

    // ------------------------------------------------------------------ collections
    async collectionsFor(ownerId: string): Promise<CollectionSummary[]> {
      const data = check(
        await client
          .from("collections")
          .select(
            `id, owner_id, title, description, is_public, updated_at,
             items:collection_items(added_at, post:posts(media:post_media(storage_path, width, height, dominant_color, position)))`,
          )
          .eq("owner_id", ownerId)
          .order("updated_at", { ascending: false }),
      ) as unknown as {
        id: string;
        owner_id: string;
        title: string;
        description: string | null;
        is_public: boolean;
        updated_at: string;
        items: { added_at: string; post: { media: RawMedia[] } | null }[];
      }[];
      return data.map((c) => {
        const items = [...c.items].sort((a, b) => b.added_at.localeCompare(a.added_at));
        return {
          id: c.id,
          ownerId: c.owner_id,
          title: c.title,
          description: c.description,
          isPublic: c.is_public,
          updatedAt: c.updated_at,
          itemCount: items.filter((i) => i.post).length,
          covers: items
            .flatMap((i) => {
              const m = [...(i.post?.media ?? [])].sort((a, b) => a.position - b.position)[0];
              const img = toImage(m);
              return img ? [img] : [];
            })
            .slice(0, 4),
        };
      });
    },

    async collection(id: string): Promise<CollectionDetail | null> {
      if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
      const row = check(
        await client
          .from("collections")
          .select(
            `id, owner_id, title, description, is_public, updated_at,
             owner:profiles!collections_owner_id_fkey(${PROFILE_COLUMNS}),
             items:collection_items(added_at, post:posts(${CARD_COLUMNS}))`,
          )
          .eq("id", id)
          .maybeSingle(),
      ) as unknown as {
        id: string;
        owner_id: string;
        title: string;
        description: string | null;
        is_public: boolean;
        updated_at: string;
        owner: RawProfile;
        items: { added_at: string; post: RawCard | null }[];
      } | null;
      if (!row) return null;
      const posts = [...row.items]
        .sort((a, b) => b.added_at.localeCompare(a.added_at))
        .flatMap((i) => (i.post ? [cardFromRow(i.post)] : []));
      return {
        id: row.id,
        ownerId: row.owner_id,
        title: row.title,
        description: row.description,
        isPublic: row.is_public,
        updatedAt: row.updated_at,
        itemCount: posts.length,
        covers: posts.flatMap((p) => (p.cover ? [p.cover] : [])).slice(0, 4),
        owner: toAuthor(row.owner),
        posts,
      };
    },

    async createCollection(input: { title: string; description: string | null; isPublic: boolean }) {
      await requireUserId();
      const data = check(
        await client
          .from("collections")
          .insert({ title: input.title, description: input.description, is_public: input.isPublic })
          .select("id")
          .single(),
      );
      return data.id;
    },

    async updateCollection(id: string, input: { title: string; description: string | null; isPublic: boolean }) {
      check(
        await client
          .from("collections")
          .update({ title: input.title, description: input.description, is_public: input.isPublic })
          .eq("id", id),
      );
    },

    async deleteCollection(id: string) {
      check(await client.from("collections").delete().eq("id", id));
    },

    async setInCollection(collectionId: string, postId: string, included: boolean) {
      if (included) {
        const res = await client.from("collection_items").insert({ collection_id: collectionId, post_id: postId });
        if (res.error && res.error.code !== "23505") throw toGalaError(res.error);
      } else {
        check(await client.from("collection_items").delete().eq("collection_id", collectionId).eq("post_id", postId));
      }
    },

    /** IDs of the caller's collections that contain a post (for the "Save to…" sheet). */
    async collectionIdsContaining(postId: string): Promise<string[]> {
      const uid = await currentUserId();
      if (!uid) return [];
      const data = check(
        await client
          .from("collection_items")
          .select("collection_id, collection:collections!inner(owner_id)")
          .eq("post_id", postId)
          .eq("collection.owner_id", uid),
      ) as unknown as { collection_id: string }[];
      return data.map((r) => r.collection_id);
    },

    // ------------------------------------------------------------------ authoring
    async myPosts(): Promise<MyPost[]> {
      const uid = await requireUserId();
      const data = check(
        await client
          .from("posts")
          .select("id, title, status, rejection_reason, created_at, published_at, media:post_media(storage_path, width, height, dominant_color, position)")
          .eq("author_id", uid)
          .order("created_at", { ascending: false }),
      ) as unknown as {
        id: string;
        title: string;
        status: PostStatus;
        rejection_reason: string | null;
        created_at: string;
        published_at: string | null;
        media: RawMedia[];
      }[];
      return data.map((p) => ({
        id: p.id,
        title: p.title,
        status: p.status,
        rejectionReason: p.rejection_reason,
        createdAt: p.created_at,
        publishedAt: p.published_at,
        cover: toImage([...p.media].sort((a, b) => a.position - b.position)[0]),
      }));
    },

    async uploadPostPhoto(path: string, body: ArrayBuffer | Blob, contentType = "image/jpeg") {
      check(
        await client.storage.from("post-media").upload(path, body, { contentType, upsert: true, cacheControl: "31536000" }),
      );
      return path;
    },

    async removePostPhotos(paths: string[]) {
      if (paths.length) check(await client.storage.from("post-media").remove(paths));
    },

    /** Create or update the caller's post. `submit` sends it to moderation (never publishes directly). */
    async upsertPost(postId: string, draft: PostDraft, submit: boolean) {
      return check(
        await client.rpc("upsert_post", {
          p_post_id: postId,
          p_title: draft.title,
          p_caption: draft.caption,
          p_category_id: draft.categoryId,
          p_occasions: draft.occasions,
          p_budget: (draft.budget ?? null) as number,
          p_tags: draft.tags,
          p_place_ids: draft.placeIds,
          p_media: draft.media.map((m) => ({
            storage_path: m.storagePath,
            width: m.width,
            height: m.height,
            alt_text: m.altText ?? null,
          })),
          p_submit: submit,
        }),
      );
    },

    async deletePost(postId: string) {
      const post = check(
        await client.from("posts").select("id, media:post_media(storage_path)").eq("id", postId).maybeSingle(),
      ) as unknown as { media: { storage_path: string }[] } | null;
      check(await client.from("posts").delete().eq("id", postId));
      const own = (post?.media ?? []).map((m) => m.storage_path).filter((p) => !p.startsWith("seed/"));
      if (own.length) await client.storage.from("post-media").remove(own);
    },

    // ------------------------------------------------------------------ safety
    async reportPost(input: { postId: string; reason: string; details: string | null }) {
      const res = await client
        .from("post_reports")
        .insert({ post_id: input.postId, reason: input.reason as Database["public"]["Enums"]["report_reason"], details: input.details });
      if (res.error?.code === "23505") throw new GalaError("You've already reported this post. Thanks — we're on it.", "23505");
      check(res);
    },

    async suggestPlace(input: { name: string; address: string | null; neighborhoodId?: number | null; categoryId?: number | null; notes: string | null }) {
      check(
        await client.from("place_suggestions").insert({
          name: input.name,
          address: input.address,
          neighborhood_id: input.neighborhoodId ?? null,
          category_id: input.categoryId ?? null,
          notes: input.notes,
        }),
      );
    },

    // ------------------------------------------------------------------ moderation (server-enforced)
    moderation: {
      async queue(status: "pending" | "rejected" | "removed" = "pending"): Promise<ModerationPost[]> {
        const data = check(
          await client
            .from("posts")
            .select(
              `id, title, caption, status, rejection_reason, created_at, published_at, submitted_at,
               author:profiles!posts_author_id_fkey(id, username, display_name, avatar_path, is_sample),
               media:post_media(storage_path, width, height, dominant_color, position)`,
            )
            .eq("status", status)
            .order("submitted_at", { ascending: true, nullsFirst: false })
            .limit(100),
        ) as unknown as (Omit<RawCard, "category" | "places"> & {
          status: PostStatus;
          rejection_reason: string | null;
          created_at: string;
          submitted_at: string | null;
        })[];
        return data.map((p) => {
          const media = [...p.media].sort((a, b) => a.position - b.position);
          return {
            id: p.id,
            title: p.title,
            caption: p.caption,
            status: p.status,
            rejectionReason: p.rejection_reason,
            createdAt: p.created_at,
            publishedAt: p.published_at,
            submittedAt: p.submitted_at,
            author: toAuthor(p.author),
            cover: toImage(media[0]),
            mediaCount: media.length,
          };
        });
      },

      async reports(status: "open" | "actioned" | "dismissed" = "open"): Promise<ModerationReport[]> {
        const data = check(
          await client
            .from("post_reports")
            .select(
              `id, reason, details, status, created_at,
               reporter:profiles!post_reports_reporter_id_fkey(username),
               post:posts(id, title, status, author:profiles!posts_author_id_fkey(username), media:post_media(storage_path, width, height, dominant_color, position))`,
            )
            .eq("status", status)
            .order("created_at", { ascending: true })
            .limit(100),
        ) as unknown as {
          id: string;
          reason: string;
          details: string | null;
          status: string;
          created_at: string;
          reporter: { username: string } | null;
          post: { id: string; title: string; status: PostStatus; author: { username: string } | null; media: RawMedia[] };
        }[];
        return data.map((r) => ({
          id: r.id,
          reason: r.reason,
          details: r.details,
          status: r.status,
          createdAt: r.created_at,
          reporter: r.reporter,
          post: {
            id: r.post.id,
            title: r.post.title,
            status: r.post.status,
            author: r.post.author,
            cover: toImage([...r.post.media].sort((a, b) => a.position - b.position)[0]),
          },
        }));
      },

      async suggestions(status: "pending" | "approved" | "rejected" = "pending"): Promise<ModerationSuggestion[]> {
        const data = check(
          await client
            .from("place_suggestions")
            .select(
              `id, name, address, notes, status, created_at,
               neighborhood:neighborhoods(name), category:categories(name),
               submitter:profiles!place_suggestions_submitted_by_fkey(username)`,
            )
            .eq("status", status)
            .order("created_at", { ascending: true }),
        ) as unknown as {
          id: string;
          name: string;
          address: string | null;
          notes: string | null;
          status: string;
          created_at: string;
          neighborhood: { name: string } | null;
          category: { name: string } | null;
          submitter: { username: string } | null;
        }[];
        return data.map((s) => ({
          id: s.id,
          name: s.name,
          address: s.address,
          notes: s.notes,
          status: s.status,
          createdAt: s.created_at,
          neighborhood: s.neighborhood?.name ?? null,
          category: s.category?.name ?? null,
          submittedBy: s.submitter?.username ?? null,
        }));
      },

      async log(limit = 50): Promise<ModerationLogEntry[]> {
        const data = check(
          await client
            .from("moderation_actions")
            .select("id, action, target_type, target_id, reason, created_at, actor:profiles!moderation_actions_actor_id_fkey(username)")
            .order("created_at", { ascending: false })
            .limit(limit),
        ) as unknown as {
          id: number;
          action: string;
          target_type: string;
          target_id: string;
          reason: string | null;
          created_at: string;
          actor: { username: string } | null;
        }[];
        return data.map((a) => ({
          id: a.id,
          action: a.action,
          targetType: a.target_type,
          targetId: a.target_id,
          reason: a.reason,
          createdAt: a.created_at,
          actor: a.actor?.username ?? null,
        }));
      },

      async moderatePost(postId: string, decision: "publish" | "reject" | "remove" | "restore", reason: string | null) {
        return check(await client.rpc("moderate_post", { p_post_id: postId, p_decision: decision, p_reason: reason ?? undefined }));
      },

      async resolveReport(reportId: string, resolution: "actioned" | "dismissed", note: string | null, removePost = false) {
        check(
          await client.rpc("resolve_report", {
            p_report_id: reportId,
            p_resolution: resolution,
            p_note: note ?? undefined,
            p_remove_post: removePost,
          }),
        );
      },

      async reviewSuggestion(id: string, decision: "approve" | "reject", note: string | null) {
        return check(
          await client.rpc("review_place_suggestion", { p_suggestion_id: id, p_decision: decision, p_note: note ?? undefined }),
        );
      },

      async setSuspended(userId: string, suspended: boolean, reason: string | null) {
        check(await client.rpc("set_user_suspended", { p_user_id: userId, p_suspended: suspended, p_reason: reason ?? undefined }));
      },
    },

    // ------------------------------------------------------------------ analytics
    /** Fire-and-forget. Never blocks UI and never throws. */
    track(event: AnalyticsEvent, platform: "web" | "ios" | "android", anonId: string, props: Record<string, string | number | boolean | null> = {}) {
      void client
        .from("analytics_events")
        .insert({ event, platform, anon_id: anonId, props })
        .then(({ error }) => {
          if (error) console.warn("[analytics]", error.message);
        });
    },
  };
}

export type GalaApi = ReturnType<typeof createGalaApi>;

# Architecture

## Shape

```
apps/web          Next.js 16 App Router: SSR/SEO pages, Server Actions for mutations, admin
apps/mobile       Expo SDK 58 + expo-router: native iOS/Android, talks to Supabase directly
packages/core     platform-independent domain logic + typed data access (createGalaApi)
packages/validation  zod 4 schemas + product constants (occasions, budgets, limits, events)
packages/database generated Supabase types (pnpm db:types)
packages/brand    design tokens + original icon path data
packages/config   shared tsconfig / eslint base
supabase/         migrations, seed.sql (generated), seed photos, RLS test suite
```

There is no custom backend. **Postgres is the API:** row-level security, column grants and a few `security definer` RPCs hold all the authorization. Both clients use the anon key and the user's JWT; the service-role key is never shipped to a browser or device. The only places it is read are the local seed and test scripts, which refuse to run against non-local URLs.

## Cross-platform data flow

```
           ┌────────── packages/validation (zod) ──────────┐
           │                                                │
 Web Server Component ─┐                          Expo screen (TanStack Query)
 Web Server Action ────┼─► packages/core createGalaApi(client) ◄─┘
 Web client (pagination, uploads) ┘           │
                                              ▼
                     Supabase: PostgREST + RPC (RLS) · Auth · Storage (policies)
```

- **Reads.** Web pages are Server Components that call `createGalaApi(serverClient)` per request, so they are SEO-friendly and personalised (`viewer_saved`). Infinite scroll uses the same API from the browser. Mobile calls the same functions inside TanStack Query.
- **Mutations.** The web uses Server Actions (`apps/web/src/app/actions.ts`): validate with the shared zod schema, then call core. Mobile calls core directly with the same schemas. Mobile never depends on Next.js.
- **Uploads.** Clients resize to a 2048 px long edge and re-encode JPEG at 0.82, which also strips EXIF/GPS. They upload straight to Storage at `<uid>/<postId>/<n>-<rand>.jpg`, then call the `upsert_post` RPC. That RPC checks every path is in the caller's folder for that post and exists in `storage.objects`, and writes the post, media, tags and places in one transaction. The client-generated `postId` is the idempotency key: a retried call updates the same post.
- **Sessions.** Web uses `@supabase/ssr` cookies, refreshed in `src/proxy.ts`, and `getUser()` checks the JWT on the server. Mobile uses supabase-js with a chunked `expo-secure-store` adapter (Keychain / Android Keystore) and pauses auto-refresh when backgrounded. Both use the same Supabase Auth users, so one account works everywhere.

## Data model

```
profiles 1─* posts *─* places (post_places, ordered)        categories, neighborhoods, tags (reference)
           │     ├─* post_media (ordered, storage_path, credit, dominant_color)
           │     ├─* post_tags ─ tags
           │     ├─* post_saves ─ profiles        place_saves ─ places
           │     └─* post_reports
           ├─* collections ─* collection_items ─ posts
           ├─* place_suggestions → (approved) places
           └── user_roles (trusted; moderator/admin)
moderation_actions (append-only audit) · analytics_events (allow-listed) · rate_limit_events
```

- **Posts are general-purpose.** A post may link zero to five places. Categories are rows, not an enum. Future verticals (wellness, fashion, beauty, travel) already exist with `is_active = false`, so turning one on needs no schema change.
- **Places** are canonical and moderator-created; users submit `place_suggestions`. They use PostGIS `geography(Point)` plus generated `lat`/`lng` columns. Price and hours are optional, and each has a `*_verified` flag that the UI displays.
- **Status model:** `draft → pending → published`, with `rejected` (author can edit and resubmit) and `removed` (moderator takedown, reversible). Only moderator RPCs can set `published`, `rejected` or `removed`.

## Security model

| Concern | Enforcement |
|---|---|
| Unpublished content | `posts` select policy: `status = 'published' OR author OR is_moderator()`. Child tables go through `can_view_post()`, which is security definer to avoid policy recursion. |
| Self-publishing | Clients have **no UPDATE grant** on posts. All writes go through `upsert_post`, which can only set draft or pending and only on the caller's own draft, pending or rejected posts. |
| Moderator privileges | `user_roles` has no client grants. `is_moderator()` is checked inside every moderation RPC. The `/admin` UI gate is cosmetic. |
| Client-forged columns | Column-level INSERT/UPDATE grants mean clients can't set `save_count`, `user_id`, `reporter_id`, `owner_id`, `is_sample`, `suspended_at` or timestamps. Defaults come from `auth.uid()`. |
| Private collections | Select policy `is_public OR owner OR moderator`. Items are readable only if both the collection and the post are visible. |
| Storage | Buckets accept image MIME types only (8 MB posts, 2 MB avatars). Writes require the first path segment to equal `auth.uid()` and the user to be active. Photos of published or removed posts are locked (`is_locked_media()`): authors can't overwrite or delete them until the post row is deleted. |
| Abuse | Atomic per-user rate limits (`pg_advisory_xact_lock`): posts 20/h, reports 20/h, suggestions 10/h, collections 30/h, saves 300/h. Reports are unique per user and post; you can't report your own post. Moderators can suspend accounts, which blocks all writes. |
| Functions | `EXECUTE` is revoked from PUBLIC/anon/authenticated by default and granted per function. Every definer function pins `search_path = ''`. |
| Analytics | Insert-only. Event names are allow-listed in a CHECK constraint, props are capped at 2 KB, and `user_id` comes from the JWT. The id is a random anon UUID that rotates every 30 days. Search text is never logged. |
| Account deletion | The client lists its storage folders (paginated), `delete_my_account()` deletes the `auth.users` row, then the still-valid JWT removes the files, which unlock once their posts are gone. Profile, posts, saves and collections cascade. Reports, suggestions and audit rows keep the reference set to NULL. |

Orphaned uploads (photos uploaded then abandoned) are possible and harmless: they live in the uploader's own folder. A periodic sweep of objects with no `post_media` row is listed in the next steps.

## Ranking (transparent, no ML)

See `search_posts` in `supabase/migrations/20261110000300_rpc.sql`.

```
engagement = ln(1 + saves)
freshness  = 2 · 0.5^(age_days / 7)      # 7-day half-life
relevance  = 4 · ts_rank + similarity(title, q)   # only when searching
score      = engagement + freshness + relevance
```

The feed and search share this one RPC, so ordering is identical on web and mobile. Filters (category, neighbourhood, all-of tags, occasion, budget ceiling, PostGIS radius clamped to 100 m–10 km, author, place) combine with AND. Text search uses a `simple`-config tsvector with weights: title A, tags/places/neighbourhood B, caption/category C. Prefix matching supports search-as-you-type, with trigram fallback on titles and place names. Triggers keep the search document fresh when tags, places or place names change. Pagination is offset-based (capped at 2000) and clients dedupe by id.

## Deep links

Canonical paths are `/p/:id`, `/place/:slug`, `/u/:username` and `/c/:id`, built by `paths` in core. Expo Router files use the same paths, so an incoming Universal Link or App Link maps directly to a screen.

- `apps/web` serves `/.well-known/apple-app-site-association` (needs `APPLE_TEAM_ID`) and `/.well-known/assetlinks.json` (needs `ANDROID_SHA256_CERT_FINGERPRINTS`).
- The Expo config declares `associatedDomains` and `intentFilters` with `autoVerify` for the host in `EXPO_PUBLIC_SITE_URL`.
- Without the app installed, links open the web page. The `gala://` custom scheme is the development fallback.

## Key decisions and tradeoffs

- **Local Supabase stack, own port range (5612x).** Gala has its own Postgres, so it doesn't touch the shared dev-sandbox project or other stacks. Migrations and `seed.sql` reproduce it exactly.
- **Public storage buckets with unguessable names.** This gives simple CDN delivery and next/image optimisation. Pending-post photos are reachable only by someone who has the exact URL. If that ever matters, switch to a private bucket with signed URLs.
- **Offset pagination.** It is simple and works with a score that changes over time. Client-side dedupe covers drift between pages. Keyset pagination can come later if the feed grows large.
- **Server-rendered masonry.** Cards are distributed using known aspect ratios, with one layout per breakpoint and only the visible one in the accessibility tree. This avoids hydration layout shift and keeps ranked reading order.
- **No ORM and no API server.** Generated types plus RLS cover the MVP. An Edge Function is the next step for anything that needs secrets, such as push notifications or image moderation APIs.

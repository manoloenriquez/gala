# Gala — agent guide

**Purpose:** a Philippine lifestyle discovery platform (Xiaohongshu/Pinterest-style IA, original brand) for BGC and Makati: posts, places, saves, collections and moderated publishing.

**Stack:**
- pnpm 10 + Turborepo, TypeScript 6.0.3 (not 7: typescript-eslint supports < 6.1)
- Next 16.4 / React 19.3 / Tailwind 4 (`apps/web`, port 4200)
- Expo SDK 58 / RN 0.88 / expo-router (`apps/mobile`)
- Supabase local stack on **5612x** ports; public schema, PostGIS
- zod 4, TanStack Query 5

## Layout

- `packages/core`: `createGalaApi(client, supabaseUrl)`, the **only** data-access layer. Add queries here, not in the apps.
- `packages/validation`: zod schemas plus constants that mirror DB check constraints. When you change one side, change the other.
- `packages/brand`: tokens and icons. `apps/web/src/app/globals.css` mirrors the tokens by hand.
- `packages/database/src/types.gen.ts`: generated; never hand-edit. Run `pnpm db:types`.
- `supabase/seed.sql`: generated from `scripts/seed-content.mjs` by `pnpm seed:generate`.

## Commands

| Task | Command |
|---|---|
| First run | `pnpm install && pnpm db:start && pnpm seed:media` |
| Dev | `pnpm dev:web` / `pnpm dev:mobile` |
| Validate | `pnpm check` (typecheck, lint, unit, RLS tests) then `pnpm test:e2e` |
| Reset DB | `pnpm db:reset` |

## Cautions

- All authorization is in Postgres (RLS, column grants, definer RPCs). A new table needs RLS, explicit grants, and a negative test in `supabase/tests/rls.test.ts`. Default privileges are revoked, so new functions aren't callable until you grant them.
- Posts are never updated directly by clients. Use the `upsert_post` RPC (authors) or `moderate_post` (moderators).
- Use explicit column lists when selecting `profiles`. `select *` fails because `suspended_at`/`updated_at` aren't granted.
- PostgREST embeds from `posts` to `profiles` must name the FK: `profiles!posts_author_id_fkey`.
- `node-linker=hoisted` is required for Expo native builds. If `pnpm install` crashes with "invalid array length", delete every `node_modules` and reinstall.
- Playwright uses any Chrome for Testing in `~/Library/Caches/ms-playwright` when its pinned build is missing.
- Sample content must stay labelled (`is_sample`). Never present unverified price or hours as fact.

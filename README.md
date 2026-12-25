# Gala

A Philippine lifestyle discovery platform: places and experiences worth trying, recommended by real people. It launches with BGC and Makati.

- **Web:** Next.js 16 (App Router, Tailwind 4)
- **Native:** Expo SDK 58 + Expo Router (iOS and Android)
- **Backend:** Supabase (Postgres + PostGIS, Auth, Storage, RLS) in a pnpm + Turborepo monorepo

- Docs: [architecture](docs/architecture/overview.md) · [design system](docs/design/design-system.md) · [mockup gallery](docs/design/mockups/index.html) · [image credits](docs/design/IMAGE_CREDITS.md)

## Prerequisites

- Node ≥ 22
- pnpm 10 (`corepack enable`)
- Docker Desktop, for the local Supabase stack
- Xcode with an iOS Simulator and/or Android Studio, for native development

## Setup

```bash
pnpm install
```

```bash
pnpm db:start
```

`db:start` starts local Supabase on ports 56121 (API), 56122 (DB) and 56123 (Studio). It applies the migrations and `seed.sql`.

```bash
pnpm seed:media
```

`seed:media` uploads the seed photos to local Storage. Repeat it after every `pnpm exec supabase db reset`; `pnpm db:reset` does both.

Then copy the env templates and fill in `ANON_KEY` from `pnpm exec supabase status -o env`:

```bash
cp apps/web/.env.example apps/web/.env.local
```

```bash
cp apps/mobile/.env.example apps/mobile/.env
```

## Run

**Web**, at http://localhost:4200:

```bash
pnpm dev:web
```

**iOS.** This opens the iOS Simulator through Expo Go:

```bash
pnpm --filter @gala/mobile ios
```

**Android.** In `apps/mobile/.env`, use `EXPO_PUBLIC_SUPABASE_URL=http://10.0.2.2:56121`. Then:

```bash
pnpm --filter @gala/mobile android
```

For a development build or store builds, use EAS: `eas build --profile development|preview|production`, run from `apps/mobile`.

### Local accounts (local stack only)

| Email | Password | Role |
|---|---|---|
| `alex@gala.test` | `gala-dev-password` | user (has a pending post, a draft and a private collection) |
| `bianca@gala.test` | `gala-dev-password` | user |
| `mod@gala.test` | `gala-dev-password` | moderator (`/admin`) |

The sample creators (`bea_brews`, `mara_eats`, …) use the same password. All their content is flagged and labelled as **sample**.

## Validate

```bash
pnpm check
```

`pnpm check` runs typecheck, lint, unit tests (core and validation) and the database authorization tests. The database tests need the local stack running.

Web end-to-end tests need the stack running and either `pnpm dev:web` or a free port 4200:

```bash
pnpm test:e2e
```

Production build of the web app:

```bash
pnpm --filter @gala/web build
```

The native bundle smoke test bundles both iOS and Android:

```bash
pnpm --filter @gala/mobile export:smoke
```

## Database

- **Migrations** live in `supabase/migrations/`: schema, functions and triggers, RPCs, then grants/RLS/storage.
- **Extensions:** postgis, pg_trgm, citext. pgcrypto is built in.
- **Regenerate types** after any schema change:

  ```bash
  pnpm db:types
  ```

- **Seed:** edit `scripts/seed-content.mjs`, then run `pnpm seed:generate` to regenerate `supabase/seed.sql`, then `pnpm db:reset`. Photos come from Wikimedia Commons (licensed, credited) and are fetched by `pnpm seed:fetch-media`; they are already committed.
- **Hosted:** create a dedicated Supabase project. Then:

  ```bash
  supabase link --project-ref <ref>
  ```

  ```bash
  supabase db push
  ```

  Don't push `seed.sql` to production. Add moderators with `insert into user_roles (user_id, role) values ('<uuid>', 'moderator')`, run as the service role in the SQL editor.

## Deploy

- **Web → Vercel.** Root directory `apps/web`, framework Next.js. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `NEXT_PUBLIC_SITE_URL`. Set `APPLE_TEAM_ID` and `ANDROID_SHA256_CERT_FINGERPRINTS` for app links.
- **Mobile → EAS Build.** Set the `EXPO_PUBLIC_*` variables per profile in `eas.json` or as EAS secrets.

## Mockups

```bash
pnpm mockups:web
```

```bash
pnpm mockups:index
```

`mockups:web` writes `docs/design/mockups/web/*.png` and needs the web dev server and seeded stack running. `mockups:index` rebuilds the gallery page.

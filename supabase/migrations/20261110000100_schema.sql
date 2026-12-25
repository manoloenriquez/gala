-- Gala — core schema.
-- Posts are general-purpose content objects; places are optional, many-to-many attachments.
-- Nothing here is restaurant-specific: categories are data, and a post may link zero places.

create extension if not exists postgis with schema extensions;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists citext with schema extensions;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.post_status as enum ('draft', 'pending', 'published', 'rejected', 'removed');
create type public.app_role as enum ('moderator', 'admin');
create type public.place_status as enum ('active', 'hidden');
create type public.report_reason as enum ('spam', 'misleading', 'inappropriate', 'harassment', 'copyright', 'other');
create type public.report_status as enum ('open', 'actioned', 'dismissed');
create type public.suggestion_status as enum ('pending', 'approved', 'rejected');
create type public.moderation_action_type as enum (
  'post_published', 'post_rejected', 'post_removed', 'post_restored',
  'report_actioned', 'report_dismissed',
  'suggestion_approved', 'suggestion_rejected',
  'user_suspended', 'user_unsuspended'
);

-- ---------------------------------------------------------------------------
-- Reference data
-- ---------------------------------------------------------------------------
create table public.categories (
  id smallint primary key,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  description text,
  sort_order smallint not null default 0,
  -- Future verticals (fashion, beauty, …) can exist but stay hidden until launched.
  is_active boolean not null default true
);

create table public.neighborhoods (
  id smallint primary key,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  city text not null,
  center extensions.geography(point, 4326),
  sort_order smallint not null default 0
);

create table public.tags (
  id bigint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[[:alnum:]][[:alnum:]-]{0,29}$' and slug = lower(slug)),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Identity
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username extensions.citext not null unique check (username ~ '^[a-z0-9_]{3,24}$'),
  display_name text not null check (char_length(display_name) between 1 and 40),
  bio text check (char_length(bio) <= 160),
  avatar_path text,
  is_sample boolean not null default false,
  suspended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Trusted authorization lives here, never on a client-writable profile column.
create table public.user_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null,
  granted_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Places
-- ---------------------------------------------------------------------------
create table public.places (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 2 and 120),
  description text check (char_length(description) <= 1000),
  category_id smallint references public.categories (id),
  address text check (char_length(address) <= 240),
  neighborhood_id smallint references public.neighborhoods (id),
  location extensions.geography(point, 4326),
  lat double precision generated always as (extensions.st_y(location::extensions.geometry)) stored,
  lng double precision generated always as (extensions.st_x(location::extensions.geometry)) stored,
  -- Pricing and hours are optional and carry an explicit verification flag.
  -- Clients must label unverified values as such.
  price_level smallint check (price_level between 1 and 4),
  price_note text check (char_length(price_note) <= 200),
  price_verified boolean not null default false,
  hours jsonb check (hours is null or jsonb_typeof(hours) = 'object'),
  hours_note text check (char_length(hours_note) <= 200),
  hours_verified boolean not null default false,
  website_url text check (website_url ~ '^https?://'),
  reservation_url text check (reservation_url ~ '^https?://'),
  is_sample boolean not null default false,
  status public.place_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search tsvector generated always as (
    setweight(to_tsvector('simple', coalesce(name, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(address, '')), 'C') ||
    setweight(to_tsvector('simple', coalesce(description, '')), 'D')
  ) stored
);
create index places_search_idx on public.places using gin (search);
create index places_name_trgm_idx on public.places using gin (name extensions.gin_trgm_ops);
create index places_location_idx on public.places using gist (location);
create index places_neighborhood_idx on public.places (neighborhood_id);

create table public.place_saves (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  place_id uuid not null references public.places (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, place_id)
);

-- ---------------------------------------------------------------------------
-- Posts
-- ---------------------------------------------------------------------------
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 90),
  caption text not null default '' check (char_length(caption) <= 2200),
  category_id smallint not null references public.categories (id),
  occasions text[] not null default '{}' check (
    cardinality(occasions) <= 3 and
    occasions <@ array['date-night', 'barkada', 'solo', 'family', 'work', 'weekend', 'celebration']
  ),
  budget smallint check (budget between 1 and 4),
  status public.post_status not null default 'draft',
  rejection_reason text check (char_length(rejection_reason) <= 500),
  submitted_at timestamptz,
  published_at timestamptz,
  save_count integer not null default 0 check (save_count >= 0),
  is_sample boolean not null default false,
  search tsvector not null default ''::tsvector,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint published_has_timestamp check (status <> 'published' or published_at is not null)
);
create index posts_feed_idx on public.posts (published_at desc) where status = 'published';
create index posts_author_idx on public.posts (author_id, created_at desc);
create index posts_status_idx on public.posts (status, submitted_at) where status = 'pending';
create index posts_category_idx on public.posts (category_id) where status = 'published';
create index posts_search_idx on public.posts using gin (search);
create index posts_title_trgm_idx on public.posts using gin (title extensions.gin_trgm_ops);
create index posts_occasions_idx on public.posts using gin (occasions);

create table public.post_media (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  position smallint not null check (position between 0 and 9),
  storage_path text not null unique check (char_length(storage_path) <= 300),
  width integer not null check (width > 0),
  height integer not null check (height > 0),
  alt_text text check (char_length(alt_text) <= 240),
  -- Attribution for licensed imagery (seed content). Shown next to the photo when present.
  credit text check (char_length(credit) <= 300),
  dominant_color text check (dominant_color ~ '^#[0-9a-f]{6}$'),
  unique (post_id, position)
);

create table public.post_places (
  post_id uuid not null references public.posts (id) on delete cascade,
  place_id uuid not null references public.places (id) on delete cascade,
  position smallint not null default 0,
  primary key (post_id, place_id)
);
create index post_places_place_idx on public.post_places (place_id);

create table public.post_tags (
  post_id uuid not null references public.posts (id) on delete cascade,
  tag_id bigint not null references public.tags (id) on delete cascade,
  primary key (post_id, tag_id)
);
create index post_tags_tag_idx on public.post_tags (tag_id);

create table public.post_saves (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);
create index post_saves_post_idx on public.post_saves (post_id);

-- ---------------------------------------------------------------------------
-- Collections
-- ---------------------------------------------------------------------------
create table public.collections (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 60),
  description text check (char_length(description) <= 280),
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index collections_owner_idx on public.collections (owner_id, updated_at desc);

create table public.collection_items (
  collection_id uuid not null references public.collections (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (collection_id, post_id)
);
create index collection_items_post_idx on public.collection_items (post_id);

-- ---------------------------------------------------------------------------
-- Community safety
-- ---------------------------------------------------------------------------
create table public.place_suggestions (
  id uuid primary key default gen_random_uuid(),
  -- Kept (anonymised) when the submitter deletes their account.
  submitted_by uuid default auth.uid() references public.profiles (id) on delete set null,
  name text not null check (char_length(name) between 2 and 120),
  address text check (char_length(address) <= 240),
  neighborhood_id smallint references public.neighborhoods (id),
  category_id smallint references public.categories (id),
  notes text check (char_length(notes) <= 500),
  status public.suggestion_status not null default 'pending',
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  review_note text check (char_length(review_note) <= 500),
  created_place_id uuid references public.places (id) on delete set null,
  created_at timestamptz not null default now()
);
create index place_suggestions_status_idx on public.place_suggestions (status, created_at);

create table public.post_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  reporter_id uuid default auth.uid() references public.profiles (id) on delete set null,
  reason public.report_reason not null,
  details text check (char_length(details) <= 500),
  status public.report_status not null default 'open',
  resolved_by uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz,
  resolution_note text check (char_length(resolution_note) <= 500),
  created_at timestamptz not null default now(),
  unique (post_id, reporter_id)
);
create index post_reports_status_idx on public.post_reports (status, created_at);

-- Append-only audit log, written only by moderation RPCs. Survives actor deletion.
create table public.moderation_actions (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  action public.moderation_action_type not null,
  target_type text not null check (target_type in ('post', 'report', 'suggestion', 'profile')),
  target_id uuid not null,
  reason text check (char_length(reason) <= 500),
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index moderation_actions_target_idx on public.moderation_actions (target_type, target_id);
create index moderation_actions_created_idx on public.moderation_actions (created_at desc);

-- ---------------------------------------------------------------------------
-- Analytics (privacy-conscious: allow-listed events, small props, rotating anon id)
-- ---------------------------------------------------------------------------
create table public.analytics_events (
  id bigint generated always as identity primary key,
  event text not null check (event in (
    'feed_viewed', 'post_opened', 'search_performed', 'place_viewed', 'post_saved', 'place_saved',
    'collection_created', 'collection_shared', 'directions_opened', 'post_submitted', 'post_shared',
    'signup_completed'
  )),
  platform text not null check (platform in ('web', 'ios', 'android')),
  anon_id uuid not null,
  -- Derived from the JWT, never supplied by the client (no column grant).
  user_id uuid default auth.uid() references auth.users (id) on delete set null,
  props jsonb not null default '{}' check (jsonb_typeof(props) = 'object' and octet_length(props::text) <= 2048),
  created_at timestamptz not null default now()
);
create index analytics_events_event_idx on public.analytics_events (event, created_at desc);

-- ---------------------------------------------------------------------------
-- Rate limiting
-- ---------------------------------------------------------------------------
create table public.rate_limit_events (
  user_id uuid not null references auth.users (id) on delete cascade,
  action text not null,
  created_at timestamptz not null default now()
);
create index rate_limit_events_idx on public.rate_limit_events (user_id, action, created_at desc);

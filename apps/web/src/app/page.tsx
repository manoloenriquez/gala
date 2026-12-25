import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { parseFilters } from "@gala/core";
import { FeedGrid } from "@/components/feed-grid";
import { FilterBar } from "@/components/filter-bar";
import { MasonrySkeleton } from "@/components/masonry";
import { EmptyState } from "@/components/states";
import { TrackView } from "@/components/track";
import { getApi, getViewer } from "@/lib/supabase/server";

export const metadata: Metadata = { alternates: { canonical: "/" } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function DiscoverPage({ searchParams }: Props) {
  const sp = await searchParams;
  const filters = parseFilters(sp);
  const { api } = await getApi();
  const [categories, neighborhoods, viewer] = await Promise.all([api.categories(), api.neighborhoods(), getViewer()]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 md:px-8">
      {!viewer && !filters.category && !filters.neighborhood && (
        <section className="pb-6 pt-8 md:pb-10 md:pt-16" aria-labelledby="intro">
          <p className="type-eyebrow">BGC · Makati</p>
          <h1 id="intro" className="type-display mt-3 max-w-3xl text-balance">
            Places worth trying, <em className="text-accent">recommended by real people.</em>
          </h1>
          <p className="mt-4 max-w-xl text-[1.0625rem] leading-relaxed text-label-2">
            Cafés, date spots, hidden gems and weekend plans — saved, organised and shared by people who&apos;ve been.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/login?mode=signup" className="pressable btn btn-primary">Create a free account</Link>
            <Link href="/search" className="pressable btn btn-secondary">Explore by mood</Link>
          </div>
        </section>
      )}
      {sp.deleted === "1" && (
        <p role="status" className="mt-6 rounded-xl bg-muted px-4 py-3 text-sm text-label-2">
          Your account and posts have been deleted.
        </p>
      )}
      <div className={`sticky top-16 z-30 -mx-4 bg-bg/90 px-4 pb-3 pt-3 backdrop-blur-xl md:-mx-8 md:px-8 ${viewer ? "md:pt-6" : ""}`}>
        <FilterBar categories={categories} neighborhoods={neighborhoods} />
      </div>
      <h2 className="sr-only">Discover feed</h2>
      <div className="pt-3">
        <Suspense key={JSON.stringify(filters)} fallback={<MasonrySkeleton />}>
          <Feed filters={filters} />
        </Suspense>
      </div>
    </div>
  );
}

async function Feed({ filters }: { filters: ReturnType<typeof parseFilters> }) {
  const { api } = await getApi();
  const page = await api.searchPosts(filters);
  if (page.items.length === 0) {
    return (
      <EmptyState
        title="Nothing here yet"
        body="No posts match these filters. Try another category or neighborhood."
        action={{ href: "/", label: "Clear filters" }}
      />
    );
  }
  return (
    <>
      <TrackView event="feed_viewed" props={{ category: filters.category ?? null, neighborhood: filters.neighborhood ?? null }} />
      <FeedGrid initial={page.items} initialNextOffset={page.nextOffset} filters={filters} />
    </>
  );
}

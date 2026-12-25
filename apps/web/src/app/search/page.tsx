import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  BUDGETS,
  OCCASIONS,
  describeFilters,
  filtersToSearchParams,
  hasActiveFilters,
  parseFilters,
  paths,
  toggleFilter,
  type SearchFilters,
} from "@gala/core";
import { FeedGrid } from "@/components/feed-grid";
import { Icon } from "@/components/icon";
import { MasonrySkeleton } from "@/components/masonry";
import { NearMeButton } from "@/components/near-me";
import { EmptyState } from "@/components/states";
import { TrackView } from "@/components/track";
import { getApi } from "@/lib/supabase/server";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const f = parseFilters(await searchParams);
  return {
    title: f.q ? `“${f.q}”` : "Explore",
    robots: hasActiveFilters(f) ? { index: false } : undefined,
    alternates: { canonical: "/search" },
  };
}

const SUGGESTED: { label: string; filters: SearchFilters }[] = [
  { label: "Date night in BGC", filters: { occasion: "date-night", neighborhood: "bgc" } },
  { label: "Work-friendly cafés", filters: { category: "cafes", occasion: "work" } },
  { label: "Under ₱300", filters: { budget: 1 } },
  { label: "Rainy-day plans", filters: { tags: ["rainy-day"] } },
  { label: "Barkada hangouts", filters: { occasion: "barkada" } },
  { label: "Hidden gems in Makati", filters: { category: "hidden-gems" } },
  { label: "Ube everything", filters: { q: "ube" } },
  { label: "Weekend in Legazpi", filters: { neighborhood: "legazpi-village", occasion: "weekend" } },
];

const href = (f: SearchFilters) => {
  const qs = filtersToSearchParams(f).toString();
  return qs ? `/search?${qs}` : "/search";
};

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex items-start gap-3">
      <span className="mt-2.5 w-24 shrink-0 text-[0.8125rem] text-label-3 max-md:hidden">{label}</span>
      <div className="no-scrollbar -mx-4 flex flex-1 gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:overflow-visible md:px-0">{children}</div>
    </div>
  );
}

export default async function SearchPage({ searchParams }: Props) {
  const f = parseFilters(await searchParams);
  const { api } = await getApi();
  const [categories, neighborhoods, tags] = await Promise.all([api.categories(), api.neighborhoods(), api.popularTags(10)]);
  const active = hasActiveFilters(f);

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-6 md:px-8 md:pt-10">
      <h1 className="type-title1">{active ? "Results" : "Explore"}</h1>
      {active && <p className="mt-1 text-label-2">{describeFilters(f, { categories, neighborhoods })}</p>}

      <div className="mt-6 space-y-3">
        <Group label="Category">
          {categories.map((c) => (
            <Link key={c.slug} href={href(toggleFilter(f, "category", c.slug))} className="chip pressable" data-active={f.category === c.slug}>
              {c.name}
            </Link>
          ))}
        </Group>
        <Group label="Where">
          <Suspense fallback={null}>
            <NearMeButton />
          </Suspense>
          {neighborhoods.map((n) => (
            <Link key={n.slug} href={href(toggleFilter(f, "neighborhood", n.slug))} className="chip pressable" data-active={f.neighborhood === n.slug}>
              {n.name}
            </Link>
          ))}
        </Group>
        <Group label="Occasion">
          {OCCASIONS.map((o) => (
            <Link key={o.slug} href={href(toggleFilter(f, "occasion", o.slug))} className="chip pressable" data-active={f.occasion === o.slug}>
              {o.label}
            </Link>
          ))}
        </Group>
        <Group label="Budget">
          {BUDGETS.map((b) => (
            <Link key={b.level} href={href(toggleFilter(f, "budget", b.level))} className="chip pressable" data-active={f.budget === b.level} aria-label={`Up to ${b.label} per person`}>
              {b.symbol} <span className="opacity-70">{b.label}</span>
            </Link>
          ))}
        </Group>
        {active && (
          <div className="flex flex-wrap items-center gap-2 pt-1 md:pl-[6.75rem]">
            <span className="text-[0.8125rem] text-label-3">Sort</span>
            <Link href={href({ ...f, sort: undefined })} className="chip pressable !min-h-8" data-active={f.sort !== "new"}>Top</Link>
            <Link href={href({ ...f, sort: "new" })} className="chip pressable !min-h-8" data-active={f.sort === "new"}>Newest</Link>
            <Link href="/search" className="ml-auto inline-flex min-h-11 items-center gap-1 text-sm font-medium text-accent">
              <Icon name="close" size={14} /> Clear all
            </Link>
          </div>
        )}
      </div>

      {!active ? (
        <section className="mt-10" aria-labelledby="suggested">
          <h2 id="suggested" className="type-eyebrow mb-3">Try</h2>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {SUGGESTED.map((s) => (
              <li key={s.label}>
                <Link href={href(s.filters)} className="pressable flex min-h-14 items-center justify-between rounded-2xl bg-muted px-4 font-medium hover:bg-sunken">
                  {s.label}
                  <Icon name="chevronRight" size={18} className="text-label-3" />
                </Link>
              </li>
            ))}
          </ul>
          {tags.length > 0 && (
            <>
              <h2 className="type-eyebrow mb-3 mt-10">Popular tags</h2>
              <div className="flex flex-wrap gap-2">
                {tags.map((t) => (
                  <Link key={t} href={paths.search({ tags: [t] })} className="chip pressable text-label-2">#{t}</Link>
                ))}
              </div>
            </>
          )}
        </section>
      ) : (
        <div className="mt-8">
          <Suspense key={JSON.stringify(f)} fallback={<MasonrySkeleton />}>
            <Results filters={f} />
          </Suspense>
        </div>
      )}
    </div>
  );
}

async function Results({ filters }: { filters: SearchFilters }) {
  const { api } = await getApi();
  const page = await api.searchPosts(filters);
  const props = {
    has_query: Boolean(filters.q),
    category: filters.category ?? null,
    neighborhood: filters.neighborhood ?? null,
    occasion: filters.occasion ?? null,
    budget: filters.budget ?? null,
    near: filters.lat != null,
    results: page.items.length,
  };
  if (!page.items.length) {
    return (
      <>
        <TrackView event="search_performed" props={props} />
        <EmptyState icon="search" title="No matches yet" body="Try fewer filters, another neighborhood, or a broader word." action={{ href: "/search", label: "Clear filters" }} />
      </>
    );
  }
  return (
    <>
      <TrackView event="search_performed" props={props} />
      <FeedGrid initial={page.items} initialNextOffset={page.nextOffset} filters={filters} />
    </>
  );
}

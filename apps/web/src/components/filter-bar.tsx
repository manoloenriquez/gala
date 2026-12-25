"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { filtersToSearchParams, parseFilters, toggleFilter, type Category, type Neighborhood, type SearchFilters } from "@gala/core";

function hrefFor(pathname: string, f: SearchFilters) {
  const qs = filtersToSearchParams(f).toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

/** Horizontally scrolling category chips + neighborhood chips. Links, so filters are shareable URLs. */
export function FilterBar({ categories, neighborhoods }: { categories: Category[]; neighborhoods: Neighborhood[] }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const f = parseFilters(params);
  return (
    <div className="space-y-2.5">
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:-mx-8 md:px-8" role="group" aria-label="Categories">
        <Link href={hrefFor(pathname, { ...f, category: undefined })} className="chip pressable" data-active={!f.category}>
          For you
        </Link>
        {categories.map((c) => (
          <Link
            key={c.slug}
            href={hrefFor(pathname, toggleFilter(f, "category", c.slug))}
            className="chip pressable"
            data-active={f.category === c.slug}
            aria-current={f.category === c.slug ? "true" : undefined}
          >
            {c.name}
          </Link>
        ))}
      </div>
      <div className="no-scrollbar -mx-4 flex items-center gap-1 overflow-x-auto px-4 md:-mx-8 md:px-8" role="group" aria-label="Neighborhoods">
        <span className="mr-1 text-[0.8125rem] text-label-3">Near</span>
        {neighborhoods.map((n) => {
          const active = f.neighborhood === n.slug;
          return (
            <Link
              key={n.slug}
             
              href={hrefFor(pathname, toggleFilter(f, "neighborhood", n.slug))}
              aria-current={active ? "true" : undefined}
              className={`pressable whitespace-nowrap rounded-full px-3 py-2 text-[0.8125rem] font-medium ${active ? "bg-accent-soft text-accent" : "text-label-2 hover:text-label"}`}
            >
              {n.name}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

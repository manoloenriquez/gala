import { useMemo } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import type { PostCard, SearchFilters } from "@gala/core";
import { api } from "@/lib/supabase";

/** Ranked, paginated posts (feed, search, place and profile grids all share this). */
export function usePostsFeed(filters: SearchFilters, scope: { author?: string; place?: string; enabled?: boolean } = {}) {
  const q = useInfiniteQuery({
    queryKey: ["posts", filters, scope.author ?? null, scope.place ?? null],
    queryFn: ({ pageParam }) => api.searchPosts(filters, { offset: pageParam, author: scope.author, place: scope.place }),
    initialPageParam: 0,
    getNextPageParam: (last) => last.nextOffset ?? undefined,
    enabled: scope.enabled ?? true,
  });
  const items = useMemo(() => {
    // Offset pagination over a live ranking can repeat an item across pages; dedupe by id.
    const seen = new Set<string>();
    const out: PostCard[] = [];
    for (const page of q.data?.pages ?? []) {
      for (const p of page.items) {
        if (seen.has(p.id)) continue;
        seen.add(p.id);
        out.push(p);
      }
    }
    return out;
  }, [q.data]);
  return { ...q, items };
}

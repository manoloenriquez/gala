"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PostCard, SearchFilters } from "@gala/core";
import { browserApi } from "@/lib/supabase/client";
import { Masonry, MasonrySkeleton } from "./masonry";
import { Icon } from "./icon";

/** Infinite feed: first page is server-rendered; later pages load from Supabase as you scroll. */
export function FeedGrid({
  initial,
  initialNextOffset,
  filters,
  scope,
  maxColumns = 5,
}: {
  initial: PostCard[];
  initialNextOffset: number | null;
  filters: SearchFilters;
  scope?: { author?: string; place?: string };
  maxColumns?: number;
}) {
  const [items, setItems] = useState(initial);
  const [nextOffset, setNextOffset] = useState(initialNextOffset);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const sentinel = useRef<HTMLDivElement>(null);
  // Reset when the server sends a new first page (filters changed) — adjusted during render, not in an effect.
  const [source, setSource] = useState(initial);
  if (source !== initial) {
    setSource(initial);
    setItems(initial);
    setNextOffset(initialNextOffset);
    setState("idle");
  }

  const loadMore = useCallback(async () => {
    if (nextOffset == null || state === "loading") return;
    setState("loading");
    try {
      const page = await browserApi().searchPosts(filters, { offset: nextOffset, ...scope });
      setItems((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...page.items.filter((p) => !seen.has(p.id))];
      });
      setNextOffset(page.nextOffset);
      setState("idle");
    } catch {
      setState("error");
    }
  }, [filters, nextOffset, scope, state]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || nextOffset == null) return;
    const io = new IntersectionObserver((entries) => entries[0]?.isIntersecting && loadMore(), { rootMargin: "800px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [loadMore, nextOffset]);

  return (
    <div>
      <Masonry posts={items} maxColumns={maxColumns} />
      <div ref={sentinel} className="h-px" />
      {state === "loading" && (
        <div className="mt-6">
          <MasonrySkeleton count={5} />
        </div>
      )}
      {state === "error" && (
        <div className="mt-10 flex flex-col items-center gap-3 text-center" role="alert">
          <p className="text-label-2">Couldn&apos;t load more posts.</p>
          <button type="button" onClick={loadMore} className="pressable btn btn-secondary">
            <Icon name="refresh" size={18} /> Try again
          </button>
        </div>
      )}
      {nextOffset == null && items.length > 8 && (
        <p className="mt-14 text-center text-sm text-label-3">You&apos;re all caught up.</p>
      )}
    </div>
  );
}

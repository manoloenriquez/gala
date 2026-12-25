"use client";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "./icon";

export function HeaderSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const urlQ = pathname === "/search" ? (params.get("q") ?? "") : "";
  const [q, setQ] = useState(urlQ);
  // Keep the box in sync when navigation changes the query (derived during render).
  const [syncedQ, setSyncedQ] = useState(urlQ);
  if (syncedQ !== urlQ) {
    setSyncedQ(urlQ);
    setQ(urlQ);
  }

  return (
    <form
      role="search"
      method="get"
      action="/search"
      className="relative w-full"
      onSubmit={(e) => {
        e.preventDefault();
        const next = new URLSearchParams(pathname === "/search" ? params : undefined);
        if (q.trim()) next.set("q", q.trim());
        else next.delete("q");
        router.push(`/search${next.toString() ? `?${next}` : ""}`);
      }}
    >
      <label htmlFor="site-search" className="sr-only">
        Search places, posts and tags
      </label>
      <Icon name="search" size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-label-3" />
      <input
        id="site-search"
        name="q"
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search cafés, date spots, #ube…"
        autoComplete="off"
        enterKeyHint="search"
        className="field !min-h-10 !rounded-full !py-2 !pl-10 text-[0.9375rem]"
      />
    </form>
  );
}

"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { formatCount } from "@gala/core";
import { setPostSavedAction } from "@/app/actions";
import { track } from "@/lib/analytics";
import { Icon } from "./icon";

/** Optimistic save toggle. Signed-out viewers are sent to sign in and returned here. */
export function SaveButton({
  postId,
  saved: initialSaved,
  count: initialCount,
  variant = "compact",
}: {
  postId: string;
  saved: boolean;
  count: number;
  variant?: "compact" | "large";
}) {
  const [saved, setSaved] = useState(initialSaved);
  const [count, setCount] = useState(initialCount);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const pathname = usePathname();

  function toggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const next = !saved;
    setSaved(next);
    setCount((c) => Math.max(0, c + (next ? 1 : -1)));
    setError(null);
    start(async () => {
      const res = await setPostSavedAction(postId, next);
      if (!res.ok) {
        setSaved(!next);
        setCount((c) => Math.max(0, c + (next ? -1 : 1)));
        if ("needsAuth" in res && res.needsAuth) router.push(`/login?next=${encodeURIComponent(pathname)}`);
        else setError(res.error);
      } else if (next) {
        track("post_saved", { post_id: postId });
      }
    });
  }

  const label = saved ? "Saved — remove from saved" : "Save";
  if (variant === "large") {
    return (
      <span className="inline-flex flex-col items-start">
        <button
          type="button"
          onClick={toggle}
          aria-pressed={saved}
          aria-label={label}
          disabled={pending && false}
          className={`pressable btn ${saved ? "btn-secondary" : "btn-primary"} min-w-[7.5rem]`}
        >
          <Icon name={saved ? "bookmarkFill" : "bookmark"} size={20} className={saved ? "text-accent" : ""} />
          {saved ? "Saved" : "Save"}
          <span className="tabular-nums opacity-70">{formatCount(count)}</span>
        </button>
        {error && <span role="alert" className="mt-1 text-xs text-danger">{error}</span>}
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      aria-label={`${label} (${count} saves)`}
      title={error ?? undefined}
      className={`pressable -mr-2 inline-flex min-h-11 min-w-11 items-center justify-end gap-1 rounded-full px-2 text-[0.8125rem] tabular-nums ${saved ? "text-accent" : "text-label-2 hover:text-label"}`}
    >
      <Icon name={saved ? "bookmarkFill" : "bookmark"} size={18} />
      <span>{formatCount(count)}</span>
    </button>
  );
}

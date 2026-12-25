"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deletePostAction } from "@/app/actions";
import { Icon } from "@/components/icon";

export function OwnerPostActions({ postId }: { postId: string }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className="pressable inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm text-label-2 hover:text-danger">
        <Icon name="trash" size={16} /> Delete post
      </button>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Confirm delete">
      <span className="text-sm">Delete this post and its photos? This can&apos;t be undone.</span>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await deletePostAction(postId);
            if (!res.ok) setError(res.error);
            else router.replace("/");
          })
        }
        className="pressable btn btn-danger !min-h-9"
      >
        {pending ? "Deleting…" : "Delete"}
      </button>
      <button type="button" onClick={() => setConfirming(false)} className="pressable btn btn-ghost !min-h-9">Cancel</button>
      {error && <p role="alert" className="w-full text-sm text-danger">{error}</p>}
    </div>
  );
}

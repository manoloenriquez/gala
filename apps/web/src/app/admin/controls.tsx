"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { moderatePostAction, resolveReportAction, reviewSuggestionAction, setSuspendedAction } from "@/app/actions";

function useAct() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      setError(null);
      const res = await fn();
      if (!res.ok) setError(res.error ?? "Failed");
      else router.refresh();
    });
  return { pending, error, run };
}

export function PostDecision({ postId, mode }: { postId: string; mode: "pending" | "removed" }) {
  const { pending, error, run } = useAct();
  const [reason, setReason] = useState("");
  return (
    <div className="flex w-full flex-col gap-2 md:w-56">
      {mode === "pending" ? (
        <>
          <button type="button" disabled={pending} onClick={() => run(() => moderatePostAction({ postId, decision: "publish" }))} className="pressable btn btn-primary">Publish</button>
          <label htmlFor={`reason-${postId}`} className="sr-only">Rejection reason</label>
          <input id={`reason-${postId}`} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (shown to author)" className="field !min-h-10 text-sm" maxLength={500} />
          <button type="button" disabled={pending || !reason.trim()} onClick={() => run(() => moderatePostAction({ postId, decision: "reject", reason }))} className="pressable btn btn-danger">Reject</button>
        </>
      ) : (
        <button type="button" disabled={pending} onClick={() => run(() => moderatePostAction({ postId, decision: "restore" }))} className="pressable btn btn-secondary">Restore</button>
      )}
      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
    </div>
  );
}

export function ReportDecision({ reportId, canRemove }: { reportId: string; canRemove: boolean }) {
  const { pending, error, run } = useAct();
  const [note, setNote] = useState("");
  return (
    <div className="flex w-full flex-col gap-2 md:w-56">
      <label htmlFor={`note-${reportId}`} className="sr-only">Moderator note</label>
      <input id={`note-${reportId}`} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (optional)" className="field !min-h-10 text-sm" maxLength={500} />
      {canRemove && (
        <button type="button" disabled={pending} onClick={() => run(() => resolveReportAction({ reportId, resolution: "actioned", note }, true))} className="pressable btn btn-danger">Remove post</button>
      )}
      <button type="button" disabled={pending} onClick={() => run(() => resolveReportAction({ reportId, resolution: "dismissed", note }, false))} className="pressable btn btn-secondary">Dismiss</button>
      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
    </div>
  );
}

export function SuggestionDecision({ id }: { id: string }) {
  const { pending, error, run } = useAct();
  const [note, setNote] = useState("");
  return (
    <div className="flex w-full flex-col gap-2 md:w-56">
      <input aria-label="Review note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (optional)" className="field !min-h-10 text-sm" maxLength={500} />
      <button type="button" disabled={pending} onClick={() => run(() => reviewSuggestionAction({ suggestionId: id, decision: "approve", note }))} className="pressable btn btn-primary">Approve &amp; create place</button>
      <button type="button" disabled={pending} onClick={() => run(() => reviewSuggestionAction({ suggestionId: id, decision: "reject", note }))} className="pressable btn btn-secondary">Reject</button>
      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
    </div>
  );
}

export function SuspendUser({ userId, username }: { userId: string; username: string }) {
  const { pending, error, run } = useAct();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="text-xs font-medium text-label-2 underline-offset-2 hover:text-danger hover:underline">Restrict @{username}…</button>;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input aria-label="Restriction reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason" className="field !min-h-9 !w-56 text-sm" />
      <button type="button" disabled={pending || !reason.trim()} onClick={() => run(() => setSuspendedAction(userId, true, reason))} className="pressable btn btn-danger !min-h-9">Restrict posting</button>
      <button type="button" onClick={() => setOpen(false)} className="pressable btn btn-ghost !min-h-9">Cancel</button>
      {error && <p role="alert" className="w-full text-xs text-danger">{error}</p>}
    </div>
  );
}

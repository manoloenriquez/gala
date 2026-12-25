"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { REPORT_REASONS } from "@gala/core";
import { reportPostAction } from "@/app/actions";
import { Icon } from "./icon";
import { Sheet } from "./sheet";

export function ReportButton({ postId, signedIn }: { postId: string; signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>("");
  const [details, setDetails] = useState("");
  const [state, setState] = useState<{ done?: boolean; error?: string }>({});
  const [pending, start] = useTransition();
  const router = useRouter();
  const pathname = usePathname();

  return (
    <>
      <button
        type="button"
        onClick={() => (signedIn ? setOpen(true) : router.push(`/login?next=${encodeURIComponent(pathname)}`))}
        className="pressable inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm text-label-2 hover:text-label"
      >
        <Icon name="flag" size={16} /> Report
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Report this post">
        {state.done ? (
          <div className="py-6 text-center">
            <p className="font-semibold">Thanks for letting us know.</p>
            <p className="mt-1 text-label-2">Our moderators will review it. Reports are anonymous to the author.</p>
            <button type="button" className="pressable btn btn-secondary mt-5" onClick={() => setOpen(false)}>Done</button>
          </div>
        ) : (
          <form
            method="post"
            onSubmit={(e) => {
              e.preventDefault();
              start(async () => {
                const res = await reportPostAction({ postId, reason, details });
                setState(res.ok ? { done: true } : { error: res.error });
              });
            }}
          >
            <fieldset>
              <legend className="mb-2 text-sm text-label-2">What&apos;s wrong with it?</legend>
              {REPORT_REASONS.map((r) => (
                <label key={r.slug} className="flex min-h-11 cursor-pointer items-center gap-3 border-b border-separator text-[0.9375rem]">
                  <input type="radio" name="reason" value={r.slug} checked={reason === r.slug} onChange={() => setReason(r.slug)} className="size-4 accent-[var(--accent)]" />
                  {r.label}
                </label>
              ))}
            </fieldset>
            <label htmlFor="report-details" className="mt-4 block text-sm text-label-2">Details (optional)</label>
            <textarea id="report-details" value={details} onChange={(e) => setDetails(e.target.value)} maxLength={500} rows={3} className="field mt-1" />
            {state.error && <p role="alert" className="mt-2 text-sm text-danger">{state.error}</p>}
            <button type="submit" disabled={!reason || pending} className="pressable btn btn-primary mt-4 w-full">
              {pending ? "Sending…" : "Send report"}
            </button>
          </form>
        )}
      </Sheet>
    </>
  );
}

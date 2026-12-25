"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createCollectionAction, deleteCollectionAction, updateCollectionAction } from "@/app/actions";
import { track } from "@/lib/analytics";
import { Icon } from "./icon";
import { Sheet } from "./sheet";

type Initial = { id: string; title: string; description: string | null; isPublic: boolean };

/** Create or edit a collection in a sheet. */
export function CollectionFormButton({ initial, label }: { initial?: Initial; label?: string }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [isPublic, setIsPublic] = useState(initial?.isPublic ?? false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`pressable btn ${initial ? "btn-secondary" : "btn-primary"}`} aria-haspopup="dialog">
        <Icon name={initial ? "edit" : "plus"} size={17} /> {label ?? (initial ? "Edit" : "New collection")}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={initial ? "Edit collection" : "New collection"}>
        <form
          method="post"
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            start(async () => {
              const input = { title, description, isPublic };
              const res = initial ? await updateCollectionAction(initial.id, input) : await createCollectionAction(input);
              if (!res.ok) return setError(res.fields?.title ?? res.error);
              if (!initial) track("collection_created", { public: isPublic });
              setOpen(false);
              if (!initial && res.data && "id" in res.data) router.push(`/c/${res.data.id}`);
              else router.refresh();
            });
          }}
        >
          <div>
            <label htmlFor="c-title" className="mb-1 block text-sm font-medium">Name</label>
            <input id="c-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} required className="field" placeholder="e.g. Date nights in BGC" />
          </div>
          <div>
            <label htmlFor="c-desc" className="mb-1 block text-sm font-medium">Description <span className="text-label-3">(optional)</span></label>
            <textarea id="c-desc" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={280} rows={2} className="field" />
          </div>
          <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-xl bg-muted px-4 py-3">
            <span>
              <span className="block font-medium">Public</span>
              <span className="block text-sm text-label-2">Anyone with the link can view it. Private collections are only visible to you.</span>
            </span>
            <input type="checkbox" role="switch" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} className="size-5 shrink-0 accent-[var(--accent)]" />
          </label>
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          <button type="submit" disabled={pending || !title.trim()} className="pressable btn btn-primary w-full">
            {pending ? "Saving…" : initial ? "Save changes" : "Create collection"}
          </button>
          {initial && (
            <div className="border-t border-separator pt-4">
              {confirmDelete ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm">Delete this collection? Saved posts stay saved.</span>
                  <button type="button" disabled={pending} onClick={() => start(async () => { const r = await deleteCollectionAction(initial.id); if (r && !r.ok) setError(r.error); })} className="pressable btn btn-danger !min-h-9">Delete</button>
                  <button type="button" onClick={() => setConfirmDelete(false)} className="pressable btn btn-ghost !min-h-9">Cancel</button>
                </div>
              ) : (
                <button type="button" onClick={() => setConfirmDelete(true)} className="pressable inline-flex min-h-11 items-center gap-1.5 text-sm text-danger">
                  <Icon name="trash" size={16} /> Delete collection
                </button>
              )}
            </div>
          )}
        </form>
      </Sheet>
    </>
  );
}

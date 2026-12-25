"use client";

import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { collectionPickerAction, createCollectionAction, setInCollectionAction } from "@/app/actions";
import { track } from "@/lib/analytics";
import { Icon } from "./icon";
import { Sheet } from "./sheet";

type Item = { id: string; title: string; isPublic: boolean; cover: string | null };

/** "Add to collection" sheet with inline create. */
export function CollectionPicker({ postId }: { postId: string }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Item[] | null>(null);
  const [containing, setContaining] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [newPublic, setNewPublic] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  const pathname = usePathname();

  function openSheet() {
    setError(null);
    start(async () => {
      const res = await collectionPickerAction(postId);
      if (!res.ok) {
        if ("needsAuth" in res && res.needsAuth) router.push(`/login?next=${encodeURIComponent(pathname)}`);
        else setError(res.error);
        return;
      }
      setItems(res.data!.collections);
      setContaining(new Set(res.data!.containing));
      setOpen(true);
    });
  }

  function toggle(id: string) {
    const included = !containing.has(id);
    setContaining((s) => {
      const n = new Set(s);
      if (included) n.add(id);
      else n.delete(id);
      return n;
    });
    start(async () => {
      const res = await setInCollectionAction(id, postId, included);
      if (!res.ok) {
        setError(res.error);
        setContaining((s) => {
          const n = new Set(s);
          if (included) n.delete(id);
          else n.add(id);
          return n;
        });
      }
    });
  }

  function create(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const res = await createCollectionAction({ title: newTitle, isPublic: newPublic }, postId);
      if (!res.ok) return setError(res.fields?.title ?? res.error);
      track("collection_created", { public: newPublic });
      setItems((prev) => [{ id: res.data!.id, title: newTitle.trim(), isPublic: newPublic, cover: null }, ...(prev ?? [])]);
      setContaining((s) => new Set(s).add(res.data!.id));
      setNewTitle("");
    });
  }

  return (
    <>
      <button type="button" onClick={openSheet} className="pressable btn btn-secondary" aria-haspopup="dialog">
        <Icon name="collections" size={19} /> Add to collection
      </button>
      {error && !open && <p role="alert" className="text-xs text-danger">{error}</p>}
      <Sheet open={open} onClose={() => setOpen(false)} title="Add to collection">
        <form onSubmit={create} method="post" className="mb-4 flex gap-2">
          <label htmlFor="new-collection" className="sr-only">New collection name</label>
          <input id="new-collection" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} maxLength={60} placeholder="New collection…" className="field" />
          <button type="submit" disabled={!newTitle.trim() || pending} className="pressable btn btn-primary">Create</button>
        </form>
        <label className="mb-4 flex items-center gap-2 text-sm text-label-2">
          <input type="checkbox" checked={newPublic} onChange={(e) => setNewPublic(e.target.checked)} className="size-4 accent-[var(--accent)]" />
          Make new collection public (anyone with the link can view)
        </label>
        {error && <p role="alert" className="mb-3 text-sm text-danger">{error}</p>}
        {items && items.length === 0 && <p className="py-6 text-center text-label-2">No collections yet — create your first above.</p>}
        <ul className="divide-y divide-separator">
          {items?.map((c) => {
            const on = containing.has(c.id);
            return (
              <li key={c.id}>
                <button type="button" onClick={() => toggle(c.id)} aria-pressed={on} className="pressable flex w-full items-center gap-3 py-3 text-left">
                  <span className="relative size-12 shrink-0 overflow-hidden rounded-[10px] bg-muted">
                    {c.cover && <Image src={c.cover} alt="" fill sizes="48px" className="object-cover" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{c.title}</span>
                    <span className="flex items-center gap-1 text-xs text-label-2">
                      <Icon name={c.isPublic ? "globe" : "lock"} size={12} /> {c.isPublic ? "Public" : "Private"}
                    </span>
                  </span>
                  <span className={`inline-flex size-7 items-center justify-center rounded-full ${on ? "bg-accent text-on-accent" : "border border-separator-strong text-transparent"}`}>
                    <Icon name="check" size={16} strokeWidth={2.25} />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </Sheet>
    </>
  );
}

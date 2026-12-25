"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  BUDGETS,
  MEDIA_LIMITS,
  OCCASIONS,
  TEXT_LIMITS,
  fieldErrors,
  imageFileSchema,
  occasionLabel,
  paths,
  postDraftSchema,
  postMediaPath,
  tagSchema,
  type Category,
  type Neighborhood,
} from "@gala/core";
import { submitPostAction, suggestPlaceAction } from "@/app/actions";
import { Icon } from "@/components/icon";
import { Sheet } from "@/components/sheet";
import { track } from "@/lib/analytics";
import { browserApi } from "@/lib/supabase/client";
import { compressImage, randomId } from "@/lib/image";

type Photo = {
  key: string;
  storagePath?: string;
  url: string;
  width?: number;
  height?: number;
  altText: string;
  status: "uploading" | "done" | "error";
  error?: string;
  file?: File;
};
type PlacePick = { id: string; name: string; neighborhood: string | null };

export type ComposerInitial = {
  postId: string;
  title: string;
  caption: string;
  categoryId: number;
  occasions: string[];
  budget: number | null;
  tags: string[];
  places: PlacePick[];
  media: { storagePath: string; url: string; width: number; height: number; altText: string }[];
};

export function Composer({
  userId,
  categories,
  neighborhoods,
  initial,
}: {
  userId: string;
  categories: Category[];
  neighborhoods: Neighborhood[];
  initial: ComposerInitial | null;
}) {
  // The post id doubles as an idempotency key: retries update the same post.
  const [postId] = useState(() => initial?.postId ?? crypto.randomUUID());
  const [step, setStep] = useState<"compose" | "preview" | "done">("compose");
  const [photos, setPhotos] = useState<Photo[]>(
    () => initial?.media.map((m) => ({ key: m.storagePath, ...m, status: "done" as const })) ?? [],
  );
  const [title, setTitle] = useState(initial?.title ?? "");
  const [caption, setCaption] = useState(initial?.caption ?? "");
  const [categoryId, setCategoryId] = useState<number | null>(initial?.categoryId ?? null);
  const [occasions, setOccasions] = useState<string[]>(initial?.occasions ?? []);
  const [budget, setBudget] = useState<number | null>(initial?.budget ?? null);
  const [tags, setTags] = useState<string[]>(initial?.tags ?? []);
  const [tagInput, setTagInput] = useState("");
  const [places, setPlaces] = useState<PlacePick[]>(initial?.places ?? []);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<"draft" | "pending" | null>(null);
  const [pending, start] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);
  const dragFrom = useRef<number | null>(null);

  const uploading = photos.some((p) => p.status === "uploading");

  async function upload(photo: Photo, index: number) {
    if (!photo.file) return;
    try {
      const { blob, width, height } = await compressImage(photo.file);
      const storagePath = postMediaPath(userId, postId, index, randomId());
      await browserApi().uploadPostPhoto(storagePath, blob);
      setPhotos((ps) => ps.map((p) => (p.key === photo.key ? { ...p, storagePath, width, height, status: "done", error: undefined, file: undefined } : p)));
    } catch (e) {
      setPhotos((ps) => ps.map((p) => (p.key === photo.key ? { ...p, status: "error", error: e instanceof Error ? e.message : "Upload failed" } : p)));
    }
  }

  function addFiles(list: FileList | null) {
    if (!list) return;
    setFormError(null);
    const room = MEDIA_LIMITS.maxImagesPerPost - photos.length;
    const files = Array.from(list).slice(0, room);
    if (list.length > room) setFormError(`Up to ${MEDIA_LIMITS.maxImagesPerPost} photos per post.`);
    const fresh: Photo[] = [];
    for (const file of files) {
      const check = imageFileSchema.safeParse({ size: file.size, type: file.type || "image/jpeg" });
      if (!check.success) {
        setFormError(`${file.name}: ${check.error.issues[0]?.message}`);
        continue;
      }
      fresh.push({ key: crypto.randomUUID(), url: URL.createObjectURL(file), altText: "", status: "uploading", file });
    }
    setPhotos((ps) => [...ps, ...fresh]);
    fresh.forEach((p, i) => upload(p, photos.length + i));
  }

  function move(from: number, to: number) {
    if (to < 0 || to >= photos.length || from === to) return;
    setPhotos((ps) => {
      const next = [...ps];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item!);
      return next;
    });
  }

  function addTag(raw: string) {
    const parsed = tagSchema.safeParse(raw);
    if (!parsed.success) return setErrors((e) => ({ ...e, tags: parsed.error.issues[0]?.message ?? "Invalid tag" }));
    if (tags.length >= TEXT_LIMITS.tagsPerPost) return setErrors((e) => ({ ...e, tags: `Up to ${TEXT_LIMITS.tagsPerPost} tags` }));
    setErrors((e) => {
      const next = { ...e };
      delete next.tags;
      return next;
    });
    if (!tags.includes(parsed.data)) setTags([...tags, parsed.data]);
    setTagInput("");
  }

  const draft = useMemo(
    () => ({
      title,
      caption,
      categoryId: categoryId ?? 0,
      occasions,
      budget,
      tags,
      placeIds: places.map((p) => p.id),
      media: photos
        .filter((p) => p.status === "done" && p.storagePath)
        .map((p) => ({ storagePath: p.storagePath!, width: p.width!, height: p.height!, altText: p.altText })),
    }),
    [title, caption, categoryId, occasions, budget, tags, places, photos],
  );

  function validate() {
    const parsed = postDraftSchema.safeParse(draft);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      setFormError("A few details need attention.");
      return null;
    }
    if (photos.some((p) => p.status !== "done")) {
      setFormError("Wait for photos to finish uploading, or remove the ones that failed.");
      return null;
    }
    setErrors({});
    setFormError(null);
    return parsed.data;
  }

  function save(submit: boolean) {
    const data = validate();
    if (!data) return;
    start(async () => {
      const res = await submitPostAction({ postId, draft: data, submit });
      if (!res.ok) {
        setErrors(res.fields ?? {});
        setFormError(res.error);
        return;
      }
      if (submit) track("post_submitted", { photos: data.media.length, places: data.placeIds.length });
      setSubmitted(submit ? "pending" : "draft");
      setStep("done");
    });
  }

  if (step === "done") {
    return (
      <div className="flex flex-col items-center py-16 text-center">
        <span className="mb-5 inline-flex size-16 items-center justify-center rounded-full bg-accent-soft text-accent">
          <Icon name="check" size={30} strokeWidth={2.25} />
        </span>
        <h1 className="type-title1">{submitted === "pending" ? "Submitted for review" : "Draft saved"}</h1>
        <p className="mt-3 max-w-md text-label-2">
          {submitted === "pending"
            ? "A moderator will check it shortly — usually within a day. You'll find it on your profile under “Only visible to you” until it's published."
            : "Only you can see drafts. Finish it any time from your profile."}
        </p>
        <div className="mt-8 flex gap-2">
          <Link href={paths.post(postId)} className="pressable btn btn-secondary">View post</Link>
          <Link href="/" className="pressable btn btn-primary">Back to Discover</Link>
        </div>
      </div>
    );
  }

  const category = categories.find((c) => c.id === categoryId);

  if (step === "preview") {
    const cover = photos[0];
    return (
      <div>
        <button type="button" onClick={() => setStep("compose")} className="pressable -ml-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-label-2 hover:text-label">
          <Icon name="chevronLeft" size={18} /> Edit
        </button>
        <h1 className="type-title1 mt-2">Preview</h1>
        <p className="mt-1 text-label-2">This is how your post will appear once a moderator publishes it.</p>
        <div className="mt-8 grid gap-8 md:grid-cols-[220px_1fr]">
          <div>
            <p className="type-eyebrow mb-2">In the feed</p>
            <div className="relative overflow-hidden rounded-card bg-muted" style={{ aspectRatio: cover?.width ? String(Math.min(Math.max(cover.width / cover.height!, 0.62), 1.25)) : "0.75" }}>
              {cover && <Image src={cover.url} alt="" fill sizes="220px" className="object-cover" unoptimized />}
            </div>
            {places[0] && <p className="mt-2.5 truncate text-xs font-medium text-label-2">{places[0].name}{places[0].neighborhood ? ` · ${places[0].neighborhood}` : ""}</p>}
            <p className="line-clamp-2 text-[0.9375rem] font-semibold leading-snug">{title}</p>
          </div>
          <div>
            <p className="type-eyebrow mb-2">The post</p>
            <div className="no-scrollbar flex snap-x snap-mandatory gap-2 overflow-x-auto">
              {photos.map((p, i) => (
                <div key={p.key} className="relative aspect-[4/5] w-56 shrink-0 snap-start overflow-hidden rounded-card bg-muted">
                  <Image src={p.url} alt={p.altText || `Photo ${i + 1}`} fill sizes="224px" className="object-cover" unoptimized />
                </div>
              ))}
            </div>
            <p className="type-eyebrow mt-6">{category?.name}</p>
            <h2 className="type-title1 mt-1">{title}</h2>
            {caption && <p className="mt-3 whitespace-pre-line leading-relaxed">{caption}</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              {budget && <span className="chip">{BUDGETS.find((b) => b.level === budget)?.symbol}</span>}
              {occasions.map((o) => <span key={o} className="chip">{occasionLabel(o)}</span>)}
              {tags.map((t) => <span key={t} className="chip text-label-2">#{t}</span>)}
            </div>
            {places.length > 0 && <p className="mt-4 text-sm text-label-2">Tagged: {places.map((p) => p.name).join(", ")}</p>}
          </div>
        </div>
        {formError && <p role="alert" className="mt-6 text-sm text-danger">{formError}</p>}
        <div className="sticky bottom-20 mt-10 flex flex-wrap justify-end gap-2 md:bottom-6">
          <button type="button" onClick={() => save(false)} disabled={pending} className="pressable btn btn-secondary">Save draft</button>
          <button type="button" onClick={() => save(true)} disabled={pending} className="pressable btn btn-primary">{pending ? "Submitting…" : "Submit for review"}</button>
        </div>
      </div>
    );
  }

  return (
    <form
      method="post"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (validate()) setStep("preview");
      }}
    >
      <h1 className="type-title1">{initial ? "Edit post" : "New post"}</h1>
      <p className="mt-1 text-label-2">Share a place or experience you&apos;d recommend. Posts are reviewed before they appear.</p>

      {/* Photos */}
      <section className="mt-8" aria-labelledby="photos-h">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 id="photos-h" className="font-semibold">Photos</h2>
          <span className="text-sm text-label-3">{photos.length}/{MEDIA_LIMITS.maxImagesPerPost} · first photo is the cover</span>
        </div>
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {photos.map((p, i) => (
            <li
              key={p.key}
              draggable
              onDragStart={() => (dragFrom.current = i)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragFrom.current != null) move(dragFrom.current, i);
                dragFrom.current = null;
              }}
              className="group relative"
            >
              <div className="relative aspect-square overflow-hidden rounded-card bg-muted">
                <Image src={p.url} alt={p.altText || `Photo ${i + 1}`} fill sizes="200px" className={`object-cover ${p.status === "uploading" ? "opacity-50" : ""}`} unoptimized />
                {p.status === "uploading" && <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold">Uploading…</span>}
                {p.status === "error" && (
                  <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/55 p-2 text-center text-xs text-white">
                    {p.error}
                    <button type="button" className="underline" onClick={() => { setPhotos((ps) => ps.map((x) => (x.key === p.key ? { ...x, status: "uploading" } : x))); upload(p, i); }}>Retry</button>
                  </span>
                )}
                {i === 0 && <span className="absolute left-1.5 top-1.5 rounded-full bg-black/55 px-2 py-0.5 text-[0.625rem] font-semibold uppercase tracking-wide text-white">Cover</span>}
              </div>
              <div className="mt-1 flex items-center justify-between">
                <span className="flex">
                  <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`Move photo ${i + 1} earlier`} className="pressable inline-flex size-9 items-center justify-center rounded-full text-label-2 hover:bg-muted disabled:opacity-30"><Icon name="chevronLeft" size={16} /></button>
                  <button type="button" onClick={() => move(i, i + 1)} disabled={i === photos.length - 1} aria-label={`Move photo ${i + 1} later`} className="pressable inline-flex size-9 items-center justify-center rounded-full text-label-2 hover:bg-muted disabled:opacity-30"><Icon name="chevronRight" size={16} /></button>
                </span>
                <button
                  type="button"
                  aria-label={`Remove photo ${i + 1}`}
                  onClick={() => {
                    if (p.storagePath && !initial?.media.some((m) => m.storagePath === p.storagePath)) void browserApi().removePostPhotos([p.storagePath]);
                    setPhotos((ps) => ps.filter((x) => x.key !== p.key));
                  }}
                  className="pressable inline-flex size-9 items-center justify-center rounded-full text-label-2 hover:bg-muted hover:text-danger"
                >
                  <Icon name="trash" size={16} />
                </button>
              </div>
              <label className="sr-only" htmlFor={`alt-${p.key}`}>Describe photo {i + 1}</label>
              <input id={`alt-${p.key}`} value={p.altText} onChange={(e) => setPhotos((ps) => ps.map((x) => (x.key === p.key ? { ...x, altText: e.target.value } : x)))} maxLength={240} placeholder="Describe photo (optional)" className="field !min-h-8 !rounded-lg !px-2 !py-1 text-xs" />
            </li>
          ))}
          {photos.length < MEDIA_LIMITS.maxImagesPerPost && (
            <li>
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); addFiles(e.dataTransfer.files); }}
                className="pressable flex aspect-square w-full flex-col items-center justify-center gap-1.5 rounded-card border-2 border-dashed border-separator-strong text-label-2 hover:bg-muted"
              >
                <Icon name="image" size={26} />
                <span className="text-sm font-medium">Add photos</span>
              </button>
            </li>
          )}
        </ul>
        <input ref={fileInput} type="file" multiple accept={MEDIA_LIMITS.acceptedInputMimeTypes.join(",")} className="sr-only" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} aria-label="Choose photos" />
        {errors.media && <p className="mt-2 text-sm text-danger">{errors.media}</p>}
        <p className="mt-2 text-xs text-label-3">Post only photos you took. Location data is stripped from photos before upload.</p>
      </section>

      {/* Text */}
      <section className="mt-10 space-y-5">
        <div>
          <label htmlFor="title" className="mb-1 block font-semibold">Title</label>
          <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={TEXT_LIMITS.title} placeholder="What should people know at a glance?" className="field text-lg" aria-invalid={Boolean(errors.title)} />
          {errors.title && <p className="mt-1 text-sm text-danger">{errors.title}</p>}
        </div>
        <div>
          <label htmlFor="caption" className="mb-1 block font-semibold">Caption</label>
          <textarea id="caption" value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={TEXT_LIMITS.caption} rows={6} placeholder="What did you order? When should people go? Any tips?" className="field leading-relaxed" />
          <p className="mt-1 text-right text-xs text-label-3">{caption.length}/{TEXT_LIMITS.caption}</p>
        </div>
      </section>

      {/* Category / occasion / budget */}
      <fieldset className="mt-8">
        <legend className="mb-2 font-semibold">Category</legend>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button key={c.id} type="button" aria-pressed={categoryId === c.id} onClick={() => setCategoryId(c.id)} className="chip pressable">{c.name}</button>
          ))}
        </div>
        {errors.categoryId && <p className="mt-1 text-sm text-danger">Pick a category</p>}
      </fieldset>
      <fieldset className="mt-6">
        <legend className="mb-2 font-semibold">Good for <span className="font-normal text-label-3">(up to 3)</span></legend>
        <div className="flex flex-wrap gap-2">
          {OCCASIONS.map((o) => {
            const on = occasions.includes(o.slug);
            return (
              <button key={o.slug} type="button" aria-pressed={on} disabled={!on && occasions.length >= 3} onClick={() => setOccasions(on ? occasions.filter((x) => x !== o.slug) : [...occasions, o.slug])} className="chip pressable disabled:opacity-40">{o.label}</button>
            );
          })}
        </div>
      </fieldset>
      <fieldset className="mt-6">
        <legend className="mb-2 font-semibold">Budget per person <span className="font-normal text-label-3">(optional)</span></legend>
        <div className="flex flex-wrap gap-2">
          {BUDGETS.map((b) => (
            <button key={b.level} type="button" aria-pressed={budget === b.level} onClick={() => setBudget(budget === b.level ? null : b.level)} className="chip pressable">{b.symbol} <span className="opacity-70">{b.label}</span></button>
          ))}
        </div>
      </fieldset>

      {/* Tags */}
      <div className="mt-6">
        <label htmlFor="tag-input" className="mb-2 block font-semibold">Tags</label>
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-muted p-2">
          {tags.map((t) => (
            <button key={t} type="button" onClick={() => setTags(tags.filter((x) => x !== t))} className="chip pressable !min-h-8 !bg-surface" aria-label={`Remove tag ${t}`}>
              #{t} <Icon name="close" size={12} />
            </button>
          ))}
          <input
            id="tag-input"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if ((e.key === "Enter" || e.key === "," || e.key === " ") && tagInput.trim()) {
                e.preventDefault();
                addTag(tagInput);
              } else if (e.key === "Backspace" && !tagInput && tags.length) setTags(tags.slice(0, -1));
            }}
            onBlur={() => tagInput.trim() && addTag(tagInput)}
            placeholder={tags.length ? "" : "coffee, date-idea, rainy-day…"}
            className="min-h-8 min-w-32 flex-1 bg-transparent px-1 outline-none"
          />
        </div>
        {errors.tags && <p className="mt-1 text-sm text-danger">{errors.tags}</p>}
      </div>

      {/* Places */}
      <PlacePicker places={places} setPlaces={setPlaces} neighborhoods={neighborhoods} categories={categories} />

      {formError && <p role="alert" className="mt-8 text-sm text-danger">{formError}</p>}
      <div className="sticky bottom-20 mt-10 flex justify-end gap-2 md:bottom-6">
        <button type="button" onClick={() => save(false)} disabled={pending || uploading || photos.length === 0} className="pressable btn btn-secondary">Save draft</button>
        <button type="submit" disabled={uploading} className="pressable btn btn-primary">{uploading ? "Uploading photos…" : "Preview"}</button>
      </div>
    </form>
  );
}

function PlacePicker({
  places,
  setPlaces,
  neighborhoods,
  categories,
}: {
  places: PlacePick[];
  setPlaces: (p: PlacePick[]) => void;
  neighborhoods: Neighborhood[];
  categories: Category[];
}) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<{ id: string; name: string; neighborhood: string | null; category: string | null; isSample: boolean }[]>([]);
  const [suggestOpen, setSuggestOpen] = useState(false);

  useEffect(() => {
    const term = q.trim();
    if (!term) return;
    const t = setTimeout(() => {
      browserApi()
        .searchPlaces(term, 6)
        .then(setResults)
        .catch(() => setResults([]));
    }, 200);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <div className="mt-8">
      <label htmlFor="place-q" className="mb-2 block font-semibold">
        Places <span className="font-normal text-label-3">(optional — posts don&apos;t need a location)</span>
      </label>
      {places.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-2">
          {places.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => setPlaces(places.filter((x) => x.id !== p.id))} className="chip pressable" aria-label={`Remove ${p.name}`}>
                <Icon name="pin" size={14} /> {p.name} <Icon name="close" size={12} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {places.length < TEXT_LIMITS.placesPerPost && (
        <div className="relative">
          <input id="place-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search places in BGC & Makati" className="field" autoComplete="off" role="combobox" aria-expanded={results.length > 0} aria-controls="place-results" />
          {q.trim() && (
            <ul id="place-results" role="listbox" className="absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-xl bg-surface shadow-[var(--shadow-float)]">
              {results.map((r) => (
                <li key={r.id} role="option" aria-selected={false}>
                  <button
                    type="button"
                    onClick={() => {
                      if (!places.some((p) => p.id === r.id)) setPlaces([...places, { id: r.id, name: r.name, neighborhood: r.neighborhood }]);
                      setQ("");
                    }}
                    className="flex min-h-12 w-full items-center gap-3 px-4 text-left hover:bg-muted"
                  >
                    <Icon name="pin" size={16} className="text-label-3" />
                    <span>
                      <span className="block font-medium">{r.name}</span>
                      <span className="block text-xs text-label-2">{[r.category, r.neighborhood, r.isSample ? "Sample" : null].filter(Boolean).join(" · ")}</span>
                    </span>
                  </button>
                </li>
              ))}
              <li>
                <button type="button" onClick={() => setSuggestOpen(true)} className="flex min-h-12 w-full items-center gap-3 px-4 text-left text-accent hover:bg-muted">
                  <Icon name="plus" size={16} /> Can&apos;t find it? Suggest “{q.trim()}”
                </button>
              </li>
            </ul>
          )}
        </div>
      )}
      <SuggestPlaceSheet key={suggestOpen ? `open-${q}` : "closed"} open={suggestOpen} onClose={() => setSuggestOpen(false)} initialName={q.trim()} neighborhoods={neighborhoods} categories={categories} />
    </div>
  );
}

function SuggestPlaceSheet({
  open,
  onClose,
  initialName,
  neighborhoods,
  categories,
}: {
  open: boolean;
  onClose: () => void;
  initialName: string;
  neighborhoods: Neighborhood[];
  categories: Category[];
}) {
  const [name, setName] = useState(initialName);
  const [address, setAddress] = useState("");
  const [neighborhoodId, setNeighborhoodId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [notes, setNotes] = useState("");
  const [state, setState] = useState<{ done?: boolean; error?: string }>({});
  const [pending, start] = useTransition();
  return (
    <Sheet open={open} onClose={onClose} title="Suggest a place">
      {state.done ? (
        <div className="py-6 text-center">
          <p className="font-semibold">Thanks! We&apos;ll review it.</p>
          <p className="mt-1 text-label-2">Once approved, you can tag it. You can submit your post without it for now.</p>
          <button type="button" onClick={onClose} className="pressable btn btn-secondary mt-5">Done</button>
        </div>
      ) : (
        <form
          method="post"
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const res = await suggestPlaceAction({ name, address, neighborhoodId: neighborhoodId || null, categoryId: categoryId || null, notes });
              setState(res.ok ? { done: true } : { error: res.fields?.name ?? res.error });
            });
          }}
        >
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Place name" aria-label="Place name" className="field" required maxLength={120} />
          <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Address (optional)" aria-label="Address" className="field" maxLength={240} />
          <div className="grid grid-cols-2 gap-2">
            <select value={neighborhoodId} onChange={(e) => setNeighborhoodId(e.target.value)} className="field" aria-label="Neighborhood">
              <option value="">Neighborhood</option>
              {neighborhoods.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
            </select>
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="field" aria-label="Category">
              <option value="">Category</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Anything that helps us verify it (optional)" aria-label="Notes" className="field" rows={2} maxLength={500} />
          {state.error && <p role="alert" className="text-sm text-danger">{state.error}</p>}
          <button type="submit" disabled={pending || name.trim().length < 2} className="pressable btn btn-primary w-full">{pending ? "Sending…" : "Send suggestion"}</button>
        </form>
      )}
    </Sheet>
  );
}

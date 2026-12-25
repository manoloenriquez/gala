import { useCallback, useRef, useState } from "react";
import * as Crypto from "expo-crypto";
import * as ImagePicker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { MEDIA_LIMITS, fieldErrors, postDraftSchema, postMediaPath, toGalaError } from "@gala/core";
import { base64ToArrayBuffer } from "@/lib/base64";
import { api } from "@/lib/supabase";

export interface ComposePhoto {
  key: string;
  uri: string;
  width: number;
  height: number;
  /** Set once uploaded; reused on retry so nothing uploads twice. */
  uploaded?: { path: string; width: number; height: number };
}

export interface ComposePlace {
  id: string;
  name: string;
  neighborhood: string | null;
}

export interface ComposeFields {
  title: string;
  caption: string;
  categoryId: number | undefined;
  occasions: string[];
  budget: number | undefined;
  tags: string[];
  places: ComposePlace[];
}

const fieldsSchema = postDraftSchema.omit({ media: true });

export function useCompose(userId: string | null) {
  // The post id doubles as an idempotency key: retries update the same post.
  const postId = useRef(Crypto.randomUUID()).current;
  const [photos, setPhotos] = useState<ComposePhoto[]>([]);
  const [fields, setFields] = useState<ComposeFields>({
    title: "",
    caption: "",
    categoryId: undefined,
    occasions: [],
    budget: undefined,
    tags: [],
    places: [],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [progress, setProgress] = useState<{ label: string; done: number; total: number } | null>(null);
  const orphans = useRef<string[]>([]);

  const set = useCallback(<K extends keyof ComposeFields>(k: K, v: ComposeFields[K]) => setFields((f) => ({ ...f, [k]: v })), []);

  async function pickPhotos() {
    const remaining = MEDIA_LIMITS.maxImagesPerPost - photos.length;
    if (remaining <= 0) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      orderedSelection: true,
      quality: 1,
    });
    if (res.canceled) return;
    const accepted = res.assets.filter(
      (a) => !a.mimeType || (MEDIA_LIMITS.acceptedInputMimeTypes as readonly string[]).includes(a.mimeType.toLowerCase()),
    );
    if (accepted.length < res.assets.length) setErrors((e) => ({ ...e, media: "Some files weren't photos we can use (JPEG, PNG, WebP or HEIC)." }));
    setPhotos((p) => [
      ...p,
      ...accepted.slice(0, remaining).map((a) => ({ key: Crypto.randomUUID(), uri: a.uri, width: a.width, height: a.height })),
    ]);
  }

  function removePhoto(key: string) {
    setPhotos((p) => {
      const gone = p.find((x) => x.key === key);
      if (gone?.uploaded) orphans.current.push(gone.uploaded.path);
      return p.filter((x) => x.key !== key);
    });
  }

  function movePhoto(key: string, dir: -1 | 1) {
    setPhotos((p) => {
      const i = p.findIndex((x) => x.key === key);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= p.length) return p;
      const next = [...p];
      [next[i], next[j]] = [next[j]!, next[i]!];
      return next;
    });
  }

  /** Field-level validation without media (used before preview). */
  function validateFields(): boolean {
    const parsed = fieldsSchema.safeParse({
      ...fields,
      budget: fields.budget ?? null,
      placeIds: fields.places.map((p) => p.id),
    });
    const errs = parsed.success ? {} : fieldErrors(parsed.error);
    if (!photos.length) errs.media = "Add at least one photo";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function uploadAll(): Promise<ComposePhoto[]> {
    if (!userId) throw new Error("Sign in to post.");
    const out: ComposePhoto[] = [];
    for (const [i, photo] of photos.entries()) {
      setProgress({ label: `Uploading photo ${i + 1} of ${photos.length}`, done: i, total: photos.length });
      if (photo.uploaded) {
        out.push(photo);
        continue;
      }
      const longEdge = Math.max(photo.width, photo.height);
      let ctx = ImageManipulator.manipulate(photo.uri);
      if (longEdge > MEDIA_LIMITS.maxDimension) {
        ctx = photo.width >= photo.height ? ctx.resize({ width: MEDIA_LIMITS.maxDimension }) : ctx.resize({ height: MEDIA_LIMITS.maxDimension });
      }
      const rendered = await ctx.renderAsync();
      const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: MEDIA_LIMITS.jpegQuality, base64: true });
      const bytes = base64ToArrayBuffer(saved.base64 ?? "");
      if (bytes.byteLength > MEDIA_LIMITS.maxImageBytes) throw new Error(`Photo ${i + 1} is too large even after resizing.`);
      const path = postMediaPath(userId, postId, i, Crypto.randomUUID());
      await api.uploadPostPhoto(path, bytes);
      const done = { ...photo, uploaded: { path, width: saved.width, height: saved.height } };
      out.push(done);
      // Persist progress so a retry skips finished uploads.
      setPhotos((p) => p.map((x) => (x.key === photo.key ? done : x)));
    }
    return out;
  }

  async function save(submit: boolean): Promise<boolean> {
    if (!validateFields()) return false;
    try {
      const uploaded = await uploadAll();
      setProgress({ label: submit ? "Submitting for review" : "Saving draft", done: photos.length, total: photos.length });
      const draft = postDraftSchema.parse({
        title: fields.title,
        caption: fields.caption,
        categoryId: fields.categoryId,
        occasions: fields.occasions,
        budget: fields.budget ?? null,
        tags: fields.tags,
        placeIds: fields.places.map((p) => p.id),
        media: uploaded.map((p) => ({ storagePath: p.uploaded!.path, width: p.uploaded!.width, height: p.uploaded!.height })),
      });
      await api.upsertPost(postId, draft, submit);
      if (orphans.current.length) {
        void api.removePostPhotos(orphans.current).catch(() => {});
        orphans.current = [];
      }
      return true;
    } catch (e) {
      setErrors({ _form: e instanceof Error && !("code" in e) ? e.message : toGalaError(e).message });
      return false;
    } finally {
      setProgress(null);
    }
  }

  /** Discard: remove anything already uploaded (nothing references it yet). */
  async function discard() {
    const paths = [...orphans.current, ...photos.flatMap((p) => (p.uploaded ? [p.uploaded.path] : []))];
    if (paths.length) await api.removePostPhotos(paths).catch(() => {});
  }

  const dirty = photos.length > 0 || fields.title.length > 0 || fields.caption.length > 0;

  return { postId, photos, fields, set, errors, setErrors, progress, pickPhotos, removePhoto, movePhoto, validateFields, save, discard, dirty };
}

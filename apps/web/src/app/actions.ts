"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  collectionSchema,
  fieldErrors,
  moderatePostSchema,
  paths,
  placeSuggestionSchema,
  postDraftSchema,
  profileUpdateSchema,
  reportSchema,
  resolveReportSchema,
  reviewSuggestionSchema,
  signInSchema,
  signUpSchema,
  toGalaError,
  uuid,
} from "@gala/core";
import { getApi } from "@/lib/supabase/server";

export type ActionResult<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: string; fields?: Record<string, string>; needsAuth?: boolean };

const fail = (e: unknown): { ok: false; error: string } => ({ ok: false, error: toGalaError(e).message });
const needAuth = { ok: false as const, error: "Sign in to continue.", needsAuth: true };

/** Only allow same-site relative redirects. */
function safeNext(next: FormDataEntryValue | null): string {
  const n = typeof next === "string" ? next : "";
  return n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/\\") ? n : "/";
}

// ---------------------------------------------------------------- auth

export async function signInAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const parsed = signInSchema.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields.", fields: fieldErrors(parsed.error) };
  const { supabase } = await getApi();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { ok: false, error: error.status === 400 ? "That email and password don't match." : error.message };
  redirect(safeNext(form.get("next")));
}

export async function signUpAction(_: ActionResult | null, form: FormData): Promise<ActionResult> {
  const parsed = signUpSchema.safeParse({
    email: form.get("email"),
    password: form.get("password"),
    displayName: form.get("displayName"),
  });
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields.", fields: fieldErrors(parsed.error) };
  const { supabase } = await getApi();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { data: { display_name: parsed.data.displayName } },
  });
  if (error) return { ok: false, error: error.message };
  if (!data.session) return { ok: true, data: undefined }; // email confirmation required
  redirect(`${safeNext(form.get("next"))}${safeNext(form.get("next")).includes("?") ? "&" : "?"}welcome=1`);
}

export async function signOutAction() {
  const { supabase } = await getApi();
  await supabase.auth.signOut();
  redirect("/");
}

// ---------------------------------------------------------------- saves

export async function setPostSavedAction(postId: string, saved: boolean): Promise<ActionResult> {
  if (!uuid.safeParse(postId).success) return { ok: false, error: "Invalid post." };
  const { api, user } = await getApi();
  if (!user) return needAuth;
  try {
    await api.setPostSaved(postId, saved);
    revalidatePath("/saved");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function setPlaceSavedAction(placeId: string, saved: boolean): Promise<ActionResult> {
  if (!uuid.safeParse(placeId).success) return { ok: false, error: "Invalid place." };
  const { api, user } = await getApi();
  if (!user) return needAuth;
  try {
    await api.setPlaceSaved(placeId, saved);
    revalidatePath("/saved");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------- collections

export async function createCollectionAction(input: unknown, addPostId?: string): Promise<ActionResult<{ id: string }>> {
  const parsed = collectionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields.", fields: fieldErrors(parsed.error) };
  const { api, user } = await getApi();
  if (!user) return needAuth;
  try {
    const id = await api.createCollection({
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      isPublic: parsed.data.isPublic,
    });
    if (addPostId && uuid.safeParse(addPostId).success) await api.setInCollection(id, addPostId, true);
    revalidatePath("/saved");
    return { ok: true, data: { id } };
  } catch (e) {
    return fail(e);
  }
}

export async function updateCollectionAction(id: string, input: unknown): Promise<ActionResult> {
  const parsed = collectionSchema.safeParse(input);
  if (!uuid.safeParse(id).success) return { ok: false, error: "Invalid collection." };
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields.", fields: fieldErrors(parsed.error) };
  const { api, user } = await getApi();
  if (!user) return needAuth;
  try {
    await api.updateCollection(id, {
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      isPublic: parsed.data.isPublic,
    });
    revalidatePath(paths.collection(id));
    revalidatePath("/saved");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteCollectionAction(id: string): Promise<ActionResult> {
  if (!uuid.safeParse(id).success) return { ok: false, error: "Invalid collection." };
  const { api, user } = await getApi();
  if (!user) return needAuth;
  try {
    await api.deleteCollection(id);
  } catch (e) {
    return fail(e);
  }
  revalidatePath("/saved");
  redirect("/saved");
}

export async function setInCollectionAction(collectionId: string, postId: string, included: boolean): Promise<ActionResult> {
  if (!uuid.safeParse(collectionId).success || !uuid.safeParse(postId).success) return { ok: false, error: "Invalid request." };
  const { api, user } = await getApi();
  if (!user) return needAuth;
  try {
    await api.setInCollection(collectionId, postId, included);
    revalidatePath(paths.collection(collectionId));
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function collectionPickerAction(postId: string): Promise<
  ActionResult<{ collections: { id: string; title: string; isPublic: boolean; cover: string | null }[]; containing: string[] }>
> {
  if (!uuid.safeParse(postId).success) return { ok: false, error: "Invalid post." };
  const { api, user } = await getApi();
  if (!user) return needAuth;
  try {
    const [collections, containing] = await Promise.all([api.collectionsFor(user.id), api.collectionIdsContaining(postId)]);
    return {
      ok: true,
      data: {
        collections: collections.map((c) => ({ id: c.id, title: c.title, isPublic: c.isPublic, cover: c.covers[0]?.url ?? null })),
        containing,
      },
    };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------- profile

export async function updateProfileAction(input: unknown, avatarPath?: string | null): Promise<ActionResult> {
  const parsed = profileUpdateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields.", fields: fieldErrors(parsed.error) };
  const { api, user } = await getApi();
  if (!user) return needAuth;
  if (avatarPath && !avatarPath.startsWith(`${user.id}/`)) return { ok: false, error: "Invalid avatar." };
  try {
    await api.updateProfile({
      username: parsed.data.username,
      displayName: parsed.data.displayName,
      bio: parsed.data.bio ?? null,
      ...(avatarPath !== undefined ? { avatarPath } : {}),
    });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteAccountAction(confirmation: string): Promise<ActionResult> {
  if (confirmation !== "DELETE") return { ok: false, error: "Type DELETE to confirm." };
  const { api, supabase, user } = await getApi();
  if (!user) return needAuth;
  try {
    await api.deleteAccount();
    await supabase.auth.signOut();
  } catch (e) {
    return fail(e);
  }
  redirect("/?deleted=1");
}

// ---------------------------------------------------------------- posts

const submitSchema = z.object({ postId: uuid, draft: postDraftSchema, submit: z.boolean() });

/** Files are uploaded directly to Storage by the browser (RLS-scoped); this records the post atomically. */
export async function submitPostAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = submitSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Some details need another look.", fields: fieldErrors(parsed.error) };
  const { api, user } = await getApi();
  if (!user) return needAuth;
  const { postId, draft, submit } = parsed.data;
  if (draft.media.some((m) => !m.storagePath.startsWith(`${user.id}/${postId}/`)))
    return { ok: false, error: "Photo upload doesn't belong to this post." };
  try {
    await api.upsertPost(postId, draft, submit);
    revalidatePath("/u/[username]", "page");
    return { ok: true, data: { id: postId } };
  } catch (e) {
    return fail(e);
  }
}

export async function deletePostAction(postId: string): Promise<ActionResult> {
  if (!uuid.safeParse(postId).success) return { ok: false, error: "Invalid post." };
  const { api, user } = await getApi();
  if (!user) return needAuth;
  try {
    await api.deletePost(postId);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------- safety

export async function reportPostAction(input: unknown): Promise<ActionResult> {
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Choose a reason.", fields: fieldErrors(parsed.error) };
  const { api, user } = await getApi();
  if (!user) return needAuth;
  try {
    await api.reportPost({ postId: parsed.data.postId, reason: parsed.data.reason, details: parsed.data.details ?? null });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function suggestPlaceAction(input: unknown): Promise<ActionResult> {
  const parsed = placeSuggestionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields.", fields: fieldErrors(parsed.error) };
  const { api, user } = await getApi();
  if (!user) return needAuth;
  try {
    await api.suggestPlace({
      name: parsed.data.name,
      address: parsed.data.address ?? null,
      neighborhoodId: parsed.data.neighborhoodId ?? null,
      categoryId: parsed.data.categoryId ?? null,
      notes: parsed.data.notes ?? null,
    });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------- moderation
// Authorization is enforced in the database (is_moderator() in every RPC); these are thin wrappers.

export async function moderatePostAction(input: unknown): Promise<ActionResult> {
  const parsed = moderatePostSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid moderation request." };
  const { api, user } = await getApi();
  if (!user) return needAuth;
  try {
    await api.moderation.moderatePost(parsed.data.postId, parsed.data.decision, parsed.data.reason ?? null);
    revalidatePath("/admin", "layout");
    revalidatePath("/");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function resolveReportAction(input: unknown, removePost: boolean): Promise<ActionResult> {
  const parsed = resolveReportSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid request." };
  const { api, user } = await getApi();
  if (!user) return needAuth;
  try {
    await api.moderation.resolveReport(parsed.data.reportId, parsed.data.resolution, parsed.data.note ?? null, removePost);
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function reviewSuggestionAction(input: unknown): Promise<ActionResult> {
  const parsed = reviewSuggestionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid request." };
  const { api, user } = await getApi();
  if (!user) return needAuth;
  try {
    await api.moderation.reviewSuggestion(parsed.data.suggestionId, parsed.data.decision, parsed.data.note ?? null);
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function setSuspendedAction(userId: string, suspended: boolean, reason: string | null): Promise<ActionResult> {
  if (!uuid.safeParse(userId).success) return { ok: false, error: "Invalid user." };
  const { api, user } = await getApi();
  if (!user) return needAuth;
  try {
    await api.moderation.setSuspended(userId, suspended, reason);
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

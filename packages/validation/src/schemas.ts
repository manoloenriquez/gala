import { z } from "zod";
import {
  ANALYTICS_EVENTS,
  MAX_NEAR_RADIUS_M,
  MEDIA_LIMITS,
  OCCASION_SLUGS,
  PAGE_SIZE,
  REPORT_REASON_SLUGS,
  TEXT_LIMITS,
} from "./constants";

const trimmed = (max: number) => z.string().trim().max(max);
const optionalText = (max: number) =>
  trimmed(max)
    .transform((v) => (v.length === 0 ? null : v))
    .nullable()
    .optional();

export const uuid = z.uuid();
export const slug = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes")
  .max(80);

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_]{3,24}$/, "3–24 characters: letters, numbers or underscores");

export const budgetLevel = z.coerce.number().int().min(1).max(4);

/** Accepts real booleans and the strings HTML forms send ("on", "true", "false", "off", ""). */
export const booleanish = z.union([
  z.boolean(),
  z
    .enum(["true", "false", "on", "off", "1", "0", ""])
    .transform((v) => v === "true" || v === "on" || v === "1"),
]);

// ---------- Auth ----------

export const emailSchema = z.email("Enter a valid email address").trim().toLowerCase().max(254);

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(72, "Use at most 72 characters");

export const signInSchema = z.object({ email: emailSchema, password: passwordSchema });
export const signUpSchema = signInSchema.extend({
  displayName: trimmed(TEXT_LIMITS.displayName).min(1, "Tell us what to call you"),
});
export const otpRequestSchema = z.object({ email: emailSchema });
export const otpVerifySchema = z.object({
  email: emailSchema,
  token: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code"),
});

// ---------- Profiles ----------

export const profileUpdateSchema = z.object({
  username: usernameSchema,
  displayName: trimmed(TEXT_LIMITS.displayName).min(1, "Display name can't be empty"),
  bio: optionalText(TEXT_LIMITS.bio),
});
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;

// ---------- Posts ----------

export const tagSchema = z
  .string()
  .trim()
  .toLowerCase()
  .transform((v) => v.replace(/^#/, ""))
  .pipe(z.string().regex(/^[\p{L}\p{N}][\p{L}\p{N}-]{0,29}$/u, "Tags: letters, numbers, dashes"));

export const postMediaInputSchema = z.object({
  storagePath: z
    .string()
    .regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\/[a-z0-9-]+\.(jpg|jpeg|png|webp)$/i, "Invalid media path"),
  width: z.number().int().positive().max(10000),
  height: z.number().int().positive().max(10000),
  altText: optionalText(TEXT_LIMITS.altText),
});

export const postDraftSchema = z.object({
  title: trimmed(TEXT_LIMITS.title).min(1, "Give your post a title"),
  caption: trimmed(TEXT_LIMITS.caption),
  categoryId: z.coerce.number().int().positive({ error: "Pick a category" }),
  occasions: z.array(z.enum(OCCASION_SLUGS)).max(3).default([]),
  budget: budgetLevel.nullable().optional(),
  tags: z
    .array(tagSchema)
    .max(TEXT_LIMITS.tagsPerPost, `Up to ${TEXT_LIMITS.tagsPerPost} tags`)
    .transform((t) => [...new Set(t)])
    .default([]),
  placeIds: z.array(uuid).max(TEXT_LIMITS.placesPerPost).default([]),
  media: z
    .array(postMediaInputSchema)
    .min(1, "Add at least one photo")
    .max(MEDIA_LIMITS.maxImagesPerPost, `Up to ${MEDIA_LIMITS.maxImagesPerPost} photos`),
});
export type PostDraftInput = z.input<typeof postDraftSchema>;
export type PostDraft = z.output<typeof postDraftSchema>;

/** What a client may do with its own post. Publishing/rejecting is moderator-only. */
export const postSubmitIntent = z.enum(["draft", "pending"]);

export const imageFileSchema = z.object({
  size: z
    .number()
    .positive()
    .max(MEDIA_LIMITS.maxImageBytes, "Each photo must be under 8 MB"),
  type: z.enum(MEDIA_LIMITS.acceptedInputMimeTypes, {
    error: "Use a JPEG, PNG, WebP or HEIC photo",
  }),
});

// ---------- Collections & saves ----------

export const collectionSchema = z.object({
  title: trimmed(TEXT_LIMITS.collectionTitle).min(1, "Name your collection"),
  description: optionalText(TEXT_LIMITS.collectionDescription),
  // Never z.coerce.boolean(): FormData sends "false", which coerces to true.
  isPublic: booleanish.default(false),
});
export type CollectionInput = z.input<typeof collectionSchema>;

export const collectionItemSchema = z.object({ collectionId: uuid, postId: uuid });

// ---------- Reports & suggestions ----------

export const reportSchema = z.object({
  postId: uuid,
  reason: z.enum(REPORT_REASON_SLUGS),
  details: optionalText(TEXT_LIMITS.reportDetails),
});

export const placeSuggestionSchema = z.object({
  name: trimmed(120).min(2, "Place name is required"),
  address: optionalText(240),
  neighborhoodId: z.coerce.number().int().positive().nullable().optional(),
  categoryId: z.coerce.number().int().positive().nullable().optional(),
  notes: optionalText(500),
});

// ---------- Moderation ----------

export const moderatePostSchema = z.object({
  postId: uuid,
  decision: z.enum(["publish", "reject", "remove", "restore"]),
  reason: optionalText(500),
});

export const resolveReportSchema = z.object({
  reportId: uuid,
  resolution: z.enum(["actioned", "dismissed"]),
  note: optionalText(500),
});

export const reviewSuggestionSchema = z.object({
  suggestionId: uuid,
  decision: z.enum(["approve", "reject"]),
  note: optionalText(500),
});

// ---------- Search ----------

const csv = z
  .union([z.string(), z.array(z.string())])
  .transform((v) => (Array.isArray(v) ? v : v.split(",")))
  .transform((v) => v.map((s) => s.trim()).filter(Boolean));

export const SORTS = ["top", "new"] as const;

/** Search/feed filters. Used for URL query strings on web and router params on mobile. */
export const searchFiltersSchema = z.object({
  q: trimmed(120).optional().catch(undefined),
  category: slug.optional().catch(undefined),
  neighborhood: slug.optional().catch(undefined),
  tags: csv.pipe(z.array(tagSchema).max(5)).optional().catch(undefined),
  occasion: z.enum(OCCASION_SLUGS).optional().catch(undefined),
  budget: budgetLevel.optional().catch(undefined),
  sort: z.enum(SORTS).optional().catch(undefined),
  lat: z.coerce.number().min(-90).max(90).optional().catch(undefined),
  lng: z.coerce.number().min(-180).max(180).optional().catch(undefined),
  radius: z.coerce.number().int().min(100).max(MAX_NEAR_RADIUS_M).optional().catch(undefined),
});
export type SearchFilters = z.output<typeof searchFiltersSchema>;

export const pageSchema = z.object({
  offset: z.coerce.number().int().min(0).max(2000).default(0),
  limit: z.coerce.number().int().min(1).max(50).default(PAGE_SIZE),
});

// ---------- Analytics ----------

export const analyticsEventSchema = z.object({
  event: z.enum(ANALYTICS_EVENTS),
  platform: z.enum(["web", "ios", "android"]),
  anonId: uuid,
  props: z
    .record(z.string().max(40), z.union([z.string().max(120), z.number(), z.boolean(), z.null()]))
    .refine((p) => Object.keys(p).length <= 12, "Too many properties")
    .refine((p) => JSON.stringify(p).length <= 2048, "Properties too large")
    .default({}),
});
export type AnalyticsEventInput = z.input<typeof analyticsEventSchema>;

/** Flatten zod issues into a field → message map for forms. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

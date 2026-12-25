// Shared product constants. These are the contract between clients and the database:
// enum-like values here must match the check constraints / enums in supabase/migrations.

export const OCCASIONS = [
  { slug: "date-night", label: "Date night" },
  { slug: "barkada", label: "Barkada hangout" },
  { slug: "solo", label: "Solo time" },
  { slug: "family", label: "Family day" },
  { slug: "work", label: "Work & study" },
  { slug: "weekend", label: "Weekend plan" },
  { slug: "celebration", label: "Celebration" },
] as const;
export type OccasionSlug = (typeof OCCASIONS)[number]["slug"];
export const OCCASION_SLUGS = OCCASIONS.map((o) => o.slug) as [OccasionSlug, ...OccasionSlug[]];

/** Budget is per person, in PHP. Levels are deliberately coarse; they are indicative, never a quote. */
export const BUDGETS = [
  { level: 1, symbol: "₱", label: "Under ₱300" },
  { level: 2, symbol: "₱₱", label: "₱300–800" },
  { level: 3, symbol: "₱₱₱", label: "₱800–2,000" },
  { level: 4, symbol: "₱₱₱₱", label: "₱2,000+" },
] as const;
export type BudgetLevel = (typeof BUDGETS)[number]["level"];

export const REPORT_REASONS = [
  { slug: "spam", label: "Spam or advertising" },
  { slug: "misleading", label: "Misleading or false information" },
  { slug: "inappropriate", label: "Inappropriate content" },
  { slug: "harassment", label: "Harassment or hate" },
  { slug: "copyright", label: "Copyright or someone else's photos" },
  { slug: "other", label: "Something else" },
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number]["slug"];
export const REPORT_REASON_SLUGS = REPORT_REASONS.map((r) => r.slug) as [
  ReportReason,
  ...ReportReason[],
];

export const POST_STATUSES = ["draft", "pending", "published", "rejected", "removed"] as const;
export type PostStatus = (typeof POST_STATUSES)[number];

export const MEDIA_LIMITS = {
  maxImagesPerPost: 10,
  /** Upload size cap, enforced again by the storage bucket. */
  maxImageBytes: 8 * 1024 * 1024,
  maxAvatarBytes: 2 * 1024 * 1024,
  /** Clients resize the long edge to this before upload. */
  maxDimension: 2048,
  jpegQuality: 0.82,
  /** What pickers accept. HEIC is converted on-device: clients always upload JPEG. */
  acceptedInputMimeTypes: ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"] as const,
  /** What the storage buckets accept (mirrors allowed_mime_types in supabase/migrations). */
  uploadMimeTypes: ["image/jpeg", "image/png", "image/webp"] as const,
} as const;

export const TEXT_LIMITS = {
  title: 90,
  caption: 2200,
  bio: 160,
  displayName: 40,
  tagsPerPost: 10,
  placesPerPost: 5,
  collectionTitle: 60,
  collectionDescription: 280,
  reportDetails: 500,
  altText: 240,
} as const;

/** Privacy-conscious analytics allow-list. Mirrors the check constraint on analytics_events.event. */
export const ANALYTICS_EVENTS = [
  "feed_viewed",
  "post_opened",
  "search_performed",
  "place_viewed",
  "post_saved",
  "place_saved",
  "collection_created",
  "collection_shared",
  "directions_opened",
  "post_submitted",
  "post_shared",
  "signup_completed",
] as const;
export type AnalyticsEvent = (typeof ANALYTICS_EVENTS)[number];

export const PAGE_SIZE = 20;

/** Maximum radius for "near me" searches, in metres. */
export const MAX_NEAR_RADIUS_M = 10_000;

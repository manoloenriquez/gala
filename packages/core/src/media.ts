export type Bucket = "post-media" | "avatars";

/** Public URL for an object in a public bucket. Works identically on web and native. */
export function publicMediaUrl(supabaseUrl: string, bucket: Bucket, path: string): string {
  const base = supabaseUrl.replace(/\/$/, "");
  const safe = path.split("/").map(encodeURIComponent).join("/");
  return `${base}/storage/v1/object/public/${bucket}/${safe}`;
}

/** Storage path for a new post photo: <uid>/<postId>/<index>-<random>.jpg (validated server-side). */
export function postMediaPath(userId: string, postId: string, index: number, random: string): string {
  const r = random.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12) || "img";
  return `${userId}/${postId}/${index}-${r}.jpg`;
}

export function avatarPath(userId: string, random: string): string {
  const r = random.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12) || "avatar";
  return `${userId}/avatar-${r}.jpg`;
}

/** Fit (w,h) inside a max long edge, preserving aspect ratio. */
export function fitWithin(width: number, height: number, maxEdge: number) {
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** Card aspect ratio clamped so a masonry column never shows a sliver or a tower. */
export function cardAspectRatio(width?: number | null, height?: number | null): number {
  if (!width || !height) return 3 / 4;
  return Math.min(Math.max(width / height, 0.62), 1.25);
}

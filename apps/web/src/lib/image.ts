"use client";
import { MEDIA_LIMITS, fitWithin } from "@gala/core";

/**
 * Decode, downscale (long edge ≤ 2048) and re-encode as JPEG in the browser.
 * Strips EXIF (incl. GPS) as a side effect of re-encoding. HEIC works where the browser decodes it (Safari).
 */
export async function compressImage(file: File, maxEdge: number = MEDIA_LIMITS.maxDimension) {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => {
    throw new Error(`Couldn't read “${file.name}”. Try a JPEG or PNG.`);
  });
  const { width, height } = fitWithin(bitmap.width, bitmap.height, maxEdge);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Image processing isn't supported in this browser.");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't compress image."))), "image/jpeg", MEDIA_LIMITS.jpegQuality),
  );
  if (blob.size > MEDIA_LIMITS.maxImageBytes) throw new Error("That photo is still too large after compression.");
  return { blob, width, height };
}

export const randomId = () => crypto.randomUUID().replace(/-/g, "").slice(0, 10);

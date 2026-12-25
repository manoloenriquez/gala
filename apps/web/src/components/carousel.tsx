"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { PostMediaItem } from "@gala/core";
import { Icon } from "./icon";

/** Immersive photo carousel: native scroll-snap (momentum + swipe for free), arrows and keys on desktop. */
export function Carousel({ media, title }: { media: PostMediaItem[]; title: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const count = media.length;

  const go = useCallback(
    (i: number) => {
      const el = track.current;
      if (!el) return;
      const next = Math.max(0, Math.min(count - 1, i));
      el.scrollTo({
        left: next * el.clientWidth,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
    },
    [count],
  );

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const onScroll = () => setIndex(Math.round(el.scrollLeft / el.clientWidth));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const first = media[0];
  const ratio = first ? Math.min(Math.max(first.width / first.height, 0.75), 1.5) : 0.8;
  const current = media[index];

  return (
    <figure aria-roledescription="carousel" aria-label={`${title} photos`}>
      <div className="relative">
        <div
          ref={track}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") go(index + 1);
            if (e.key === "ArrowLeft") go(index - 1);
          }}
          className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain md:rounded-[18px]"
          style={{ aspectRatio: String(ratio), background: first?.color ?? "var(--surface-muted)" }}
        >
          {media.map((m, i) => (
            <div
              key={m.id}
              className="relative h-full w-full shrink-0 snap-center snap-always"
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}`}
              style={{ background: m.color ?? undefined }}
            >
              <Image
                src={m.url}
                alt={m.altText ?? (i === 0 ? title : `${title} — photo ${i + 1}`)}
                fill
                priority={i === 0}
                sizes="(min-width: 1024px) 60vw, 100vw"
                className="object-cover"
              />
            </div>
          ))}
        </div>
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(index - 1)}
              disabled={index === 0}
              aria-label="Previous photo"
              className="pressable chrome absolute left-3 top-1/2 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full text-label shadow-[var(--shadow-float)] disabled:opacity-0 md:flex"
            >
              <Icon name="chevronLeft" size={20} />
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              disabled={index === count - 1}
              aria-label="Next photo"
              className="pressable chrome absolute right-3 top-1/2 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full text-label shadow-[var(--shadow-float)] disabled:opacity-0 md:flex"
            >
              <Icon name="chevronRight" size={20} />
            </button>
            <div
              className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5"
              aria-hidden
            >
              {media.map((m, i) => (
                <span
                  key={m.id}
                  className={`h-1.5 rounded-full bg-white shadow transition-all duration-300 ${i === index ? "w-4 opacity-100" : "w-1.5 opacity-60"}`}
                />
              ))}
            </div>
            <p className="sr-only" aria-live="polite">
              Photo {index + 1} of {count}
            </p>
          </>
        )}
      </div>
      {current?.credit && (
        <figcaption className="px-4 pt-2 text-[0.6875rem] leading-snug text-label-3 md:px-0">
          {current.credit}
        </figcaption>
      )}
    </figure>
  );
}

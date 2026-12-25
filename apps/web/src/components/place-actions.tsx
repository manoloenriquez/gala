"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { directionsUrl } from "@gala/core";
import { setPlaceSavedAction } from "@/app/actions";
import { track } from "@/lib/analytics";
import { Icon } from "./icon";

export function DirectionsButton({ place }: { place: { id: string; name: string; lat: number | null; lng: number | null; address: string | null } }) {
  const google = directionsUrl(place, "google");
  if (!google) return null;
  return (
    <a
      href={google}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => {
        track("directions_opened", { place_id: place.id });
        // Apple devices: open Apple Maps instead (opens the app on iOS/macOS).
        if (/iPhone|iPad|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 0) {
          const apple = directionsUrl(place, "apple");
          if (apple) {
            e.preventDefault();
            window.location.href = apple;
          }
        }
      }}
      className="pressable btn btn-primary"
    >
      <Icon name="directions" size={19} /> Directions
    </a>
  );
}

export function SavePlaceButton({ placeId, saved: initial }: { placeId: string; saved: boolean }) {
  const [saved, setSaved] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const pathname = usePathname();
  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        aria-pressed={saved}
        disabled={pending}
        onClick={() => {
          const next = !saved;
          setSaved(next);
          start(async () => {
            const res = await setPlaceSavedAction(placeId, next);
            if (!res.ok) {
              setSaved(!next);
              if ("needsAuth" in res && res.needsAuth) router.push(`/login?next=${encodeURIComponent(pathname)}`);
              else setError(res.error);
            } else if (next) track("place_saved", { place_id: placeId });
          });
        }}
        className="pressable btn btn-secondary"
      >
        <Icon name={saved ? "bookmarkFill" : "bookmark"} size={19} className={saved ? "text-accent" : ""} />
        {saved ? "On your list" : "Want to go"}
      </button>
      {error && <span role="alert" className="mt-1 text-xs text-danger">{error}</span>}
    </span>
  );
}

"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { filtersToSearchParams, parseFilters } from "@gala/core";
import { Icon } from "./icon";

/** Location is requested only when the person taps, rounded to ~100 m, and never stored. */
export function NearMeButton() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const f = parseFilters(params);
  const [state, setState] = useState<"idle" | "locating" | "denied">("idle");
  const active = f.lat != null;

  function go(next: typeof f) {
    const qs = filtersToSearchParams(next).toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        aria-pressed={active}
        className="chip pressable"
        onClick={() => {
          if (active) return go({ ...f, lat: undefined, lng: undefined, radius: undefined });
          if (!navigator.geolocation) return setState("denied");
          setState("locating");
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              setState("idle");
              const round = (n: number) => Math.round(n * 1000) / 1000;
              go({ ...f, lat: round(pos.coords.latitude), lng: round(pos.coords.longitude), radius: 2000 });
            },
            () => setState("denied"),
            { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 },
          );
        }}
      >
        <Icon name="pin" size={15} />
        {state === "locating" ? "Locating…" : active ? "Near me · 2 km" : "Near me"}
      </button>
      {state === "denied" && <span role="alert" className="mt-1 text-xs text-label-2">Location unavailable — pick a neighborhood instead.</span>}
    </span>
  );
}

"use client";
import { useEffect } from "react";
import type { AnalyticsEvent } from "@gala/validation";
import { track } from "@/lib/analytics";

/** Records a view event once per mount. */
export function TrackView({ event, props }: { event: AnalyticsEvent; props?: Record<string, string | number | boolean | null> }) {
  const key = JSON.stringify(props ?? {});
  useEffect(() => {
    track(event, JSON.parse(key));
  }, [event, key]);
  return null;
}

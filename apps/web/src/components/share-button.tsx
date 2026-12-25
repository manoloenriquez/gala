"use client";
import { useState } from "react";
import type { AnalyticsEvent } from "@gala/validation";
import { track } from "@/lib/analytics";
import { Icon } from "./icon";

/** Native share sheet where available; copies the canonical link otherwise. */
export function ShareButton({
  url,
  title,
  event = "post_shared",
  props = {},
  label = "Share",
  className = "pressable btn btn-secondary",
}: {
  url: string;
  title: string;
  event?: AnalyticsEvent;
  props?: Record<string, string>;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
      track(event, props);
    } catch {
      /* user dismissed the share sheet */
    }
  }
  return (
    <button type="button" onClick={share} className={className}>
      <Icon name={copied ? "check" : "share"} size={19} />
      <span aria-live="polite">{copied ? "Link copied" : label}</span>
    </button>
  );
}

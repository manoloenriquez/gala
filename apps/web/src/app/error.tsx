"use client";
import { Icon } from "@/components/icon";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center px-6 py-24 text-center" role="alert">
      <span className="mb-5 inline-flex size-14 items-center justify-center rounded-full bg-muted text-label-2">
        <Icon name="info" size={26} />
      </span>
      <h1 className="type-title2">Something went wrong</h1>
      <p className="mt-2 text-label-2">We couldn&apos;t load this page. Check your connection and try again.</p>
      <button type="button" onClick={reset} className="pressable btn btn-secondary mt-6">
        <Icon name="refresh" size={18} /> Try again
      </button>
    </div>
  );
}

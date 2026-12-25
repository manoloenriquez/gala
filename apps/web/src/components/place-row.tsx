import Link from "next/link";
import { paths, type PlaceSummary } from "@gala/core";
import { Icon } from "./icon";
import { SampleBadge } from "./sample-badge";

export function PlaceRow({ place }: { place: PlaceSummary }) {
  return (
    <Link href={paths.place(place.slug)} className="pressable group flex items-center gap-3 rounded-2xl bg-muted p-3 pr-4 hover:bg-sunken">
      <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface text-accent">
        <Icon name="pin" size={21} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate font-semibold">{place.name}</span>
          {place.isSample && <SampleBadge />}
        </span>
        <span className="block truncate text-[0.8125rem] text-label-2">
          {[place.category?.name, place.neighborhood?.name].filter(Boolean).join(" · ")}
        </span>
      </span>
      <Icon name="chevronRight" size={18} className="text-label-3 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

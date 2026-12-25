import Image from "next/image";
import Link from "next/link";
import { paths, pluralize, type CollectionSummary } from "@gala/core";
import { Icon } from "./icon";

/** Mosaic cover: one hero image with up to two supporting tiles. */
export function CollectionCard({ collection }: { collection: CollectionSummary }) {
  const [a, b, c] = collection.covers;
  return (
    <Link href={paths.collection(collection.id)} className="pressable group block">
      <div className="grid aspect-[4/3] grid-cols-3 grid-rows-2 gap-0.5 overflow-hidden rounded-card bg-muted">
        <div className="relative col-span-2 row-span-2" style={{ background: a?.color ?? undefined }}>
          {a && <Image src={a.url} alt="" fill sizes="(min-width: 768px) 22vw, 60vw" className="object-cover" />}
        </div>
        <div className="relative" style={{ background: b?.color ?? "var(--surface-sunken)" }}>
          {b && <Image src={b.url} alt="" fill sizes="12vw" className="object-cover" />}
        </div>
        <div className="relative" style={{ background: c?.color ?? "var(--surface-sunken)" }}>
          {c && <Image src={c.url} alt="" fill sizes="12vw" className="object-cover" />}
        </div>
      </div>
      <div className="px-0.5 pt-2.5">
        <h3 className="truncate font-semibold tracking-[-0.012em]">{collection.title}</h3>
        <p className="mt-0.5 flex items-center gap-1.5 text-[0.8125rem] text-label-2">
          <Icon name={collection.isPublic ? "globe" : "lock"} size={13} />
          {collection.isPublic ? "Public" : "Private"} · {pluralize(collection.itemCount, "post")}
        </p>
      </div>
    </Link>
  );
}

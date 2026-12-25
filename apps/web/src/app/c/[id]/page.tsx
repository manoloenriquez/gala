import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { absoluteUrl, paths, pluralize } from "@gala/core";
import { Avatar } from "@/components/avatar";
import { CollectionFormButton } from "@/components/collection-form";
import { Icon } from "@/components/icon";
import { Masonry } from "@/components/masonry";
import { ShareButton } from "@/components/share-button";
import { EmptyState } from "@/components/states";
import { getApi } from "@/lib/supabase/server";
import { env } from "@/lib/env";

type Props = { params: Promise<{ id: string }> };

const load = cache(async (id: string) => (await getApi()).api.collection(id));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const c = await load(id);
  if (!c) return { title: "Collection not found" };
  return {
    title: `${c.title} — a collection by ${c.owner.displayName}`,
    description: c.description ?? `${pluralize(c.itemCount, "place")} and posts saved on Gala`,
    robots: c.isPublic ? undefined : { index: false, follow: false },
    openGraph: { images: c.covers[0] ? [{ url: c.covers[0].url }] : undefined },
  };
}

export default async function CollectionPage({ params }: Props) {
  const { id } = await params;
  const c = await load(id);
  if (!c) notFound(); // private collections are invisible to everyone but the owner (RLS)
  const { user } = await getApi();
  const isOwner = user?.id === c.ownerId;

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-8 md:px-8 md:pt-14">
      <header className="max-w-3xl">
        <p className="type-eyebrow flex items-center gap-1.5">
          <Icon name={c.isPublic ? "globe" : "lock"} size={13} /> {c.isPublic ? "Public collection" : "Private collection"} · {pluralize(c.itemCount, "post")}
        </p>
        <h1 className="type-display mt-3 text-balance">{c.title}</h1>
        {c.description && <p className="mt-3 text-[1.0625rem] text-label-2">{c.description}</p>}
        <Link href={paths.profile(c.owner.username)} className="pressable mt-5 inline-flex items-center gap-2 text-sm">
          <Avatar name={c.owner.displayName} url={c.owner.avatarUrl} size={26} />
          <span>by <span className="font-semibold">{c.owner.displayName}</span></span>
        </Link>
        <div className="mt-6 flex flex-wrap gap-2">
          {c.isPublic ? (
            <ShareButton url={absoluteUrl(env.siteUrl, paths.collection(c.id))} title={c.title} event="collection_shared" props={{ collection_id: c.id }} label="Share collection" />
          ) : (
            isOwner && <p className="flex items-center text-sm text-label-2">Make it public to share a link.</p>
          )}
          {isOwner && <CollectionFormButton initial={{ id: c.id, title: c.title, description: c.description, isPublic: c.isPublic }} />}
        </div>
      </header>
      <div className="mt-10">
        {c.posts.length ? (
          <Masonry posts={c.posts} />
        ) : (
          <EmptyState icon="bookmark" title="Nothing here yet" body={isOwner ? "Open any post and use “Add to collection”." : undefined} action={isOwner ? { href: "/", label: "Discover posts" } : undefined} />
        )}
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CollectionCard } from "@/components/collection-card";
import { CollectionFormButton } from "@/components/collection-form";
import { Masonry } from "@/components/masonry";
import { PlaceRow } from "@/components/place-row";
import { EmptyState } from "@/components/states";
import { getApi } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Saved", robots: { index: false } };

type Props = { searchParams: Promise<{ tab?: string }> };
const TABS = [
  { id: "collections", label: "Collections" },
  { id: "posts", label: "Saved posts" },
  { id: "places", label: "Want to go" },
] as const;

export default async function SavedPage({ searchParams }: Props) {
  const { api, user } = await getApi();
  if (!user) redirect("/login?next=/saved");
  const { tab } = await searchParams;
  const view = TABS.find((t) => t.id === tab)?.id ?? "collections";

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-8 md:px-8 md:pt-14">
      <div className="flex items-end justify-between gap-4">
        <h1 className="type-title1">Saved</h1>
        {view === "collections" && <CollectionFormButton />}
      </div>
      <nav aria-label="Saved sections" className="mt-6 flex gap-6 border-b border-separator">
        {TABS.map((t) => (
          <Link key={t.id} href={t.id === "collections" ? "/saved" : `/saved?tab=${t.id}`} aria-current={view === t.id ? "page" : undefined}
            className={`-mb-px border-b-2 pb-3 text-[0.9375rem] font-semibold ${view === t.id ? "border-label text-label" : "border-transparent text-label-2 hover:text-label"}`}>
            {t.label}
          </Link>
        ))}
      </nav>
      <div className="pt-6">
        {view === "collections" && <Collections />}
        {view === "posts" && <Posts />}
        {view === "places" && <Places />}
      </div>
    </div>
  );

  async function Collections() {
    const list = await api.collectionsFor(user!.id);
    if (!list.length) return <EmptyState icon="collections" title="Plan with collections" body="Group saved posts into lists like “Date nights” or “Work cafés”. Keep them private or share a link." />;
    return (
      <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {list.map((c) => <li key={c.id}><CollectionCard collection={c} /></li>)}
      </ul>
    );
  }
  async function Posts() {
    const posts = await api.savedPosts();
    if (!posts.length) return <EmptyState icon="bookmark" title="Nothing saved yet" body="Tap the bookmark on any post to keep it here." action={{ href: "/", label: "Discover posts" }} />;
    return <Masonry posts={posts} />;
  }
  async function Places() {
    const places = await api.savedPlaces();
    if (!places.length) return <EmptyState icon="pin" title="No places on your list" body="Tap “Want to go” on a place to keep track of it." action={{ href: "/search", label: "Explore places" }} />;
    return <ul className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">{places.map((p) => <li key={p.id}><PlaceRow place={p} /></li>)}</ul>;
  }
}

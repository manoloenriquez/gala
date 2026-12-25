import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { absoluteUrl, budgetInfo, formatHours, paths } from "@gala/core";
import { FeedGrid } from "@/components/feed-grid";
import { Icon } from "@/components/icon";
import { MasonrySkeleton } from "@/components/masonry";
import { DirectionsButton, SavePlaceButton } from "@/components/place-actions";
import { SampleBadge } from "@/components/sample-badge";
import { ShareButton } from "@/components/share-button";
import { EmptyState } from "@/components/states";
import { TrackView } from "@/components/track";
import { getApi } from "@/lib/supabase/server";
import { env } from "@/lib/env";

type Props = { params: Promise<{ slug: string }> };

const loadPlace = cache(async (slug: string) => {
  const { api } = await getApi();
  const place = await api.place(slug);
  if (!place) return null;
  const posts = await api.searchPosts({}, { place: place.id });
  return { place, posts };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await loadPlace(slug);
  if (!data) return { title: "Place not found" };
  const { place, posts } = data;
  const description = place.description ?? `${place.name} in ${place.neighborhood?.name ?? "Metro Manila"} on Gala`;
  const cover = posts.items[0]?.cover;
  return {
    title: place.name,
    description,
    alternates: { canonical: paths.place(place.slug) },
    openGraph: { title: place.name, description, images: cover ? [{ url: cover.url }] : undefined },
  };
}

export default async function PlacePage({ params }: Props) {
  const { slug } = await params;
  const data = await loadPlace(slug);
  if (!data) notFound();
  const { place, posts } = data;
  const hero = posts.items[0]?.cover ?? null;
  const price = budgetInfo(place.priceLevel);
  const hours = formatHours(place.hours, place.hoursVerified);

  return (
    <div className="mx-auto max-w-[1280px] md:px-8 md:pt-8">
      <TrackView event="place_viewed" props={{ place_id: place.id }} />
      <header className="grid gap-6 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-end md:gap-12">
        <div className="relative aspect-[4/3] overflow-hidden bg-muted md:aspect-[16/10] md:rounded-[18px]" style={{ background: hero?.color ?? undefined }}>
          {hero ? (
            <Image src={hero.url} alt={`Photo from a post at ${place.name}`} fill priority sizes="(min-width: 768px) 60vw, 100vw" className="object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-label-3">
              <Icon name="pin" size={40} />
            </div>
          )}
        </div>
        <div className="px-4 md:px-0 md:pb-2">
          <p className="type-eyebrow flex items-center gap-2">
            {[place.category?.name, place.neighborhood?.name].filter(Boolean).join(" · ")}
            {place.isSample && <SampleBadge label="Sample place" />}
          </p>
          <h1 className="type-display mt-3 text-balance">{place.name}</h1>
          {place.address && (
            <p className="mt-3 flex items-start gap-1.5 text-label-2">
              <Icon name="pin" size={18} className="mt-0.5 shrink-0" /> {place.address}
            </p>
          )}
          <div className="mt-6 flex flex-wrap gap-2">
            <DirectionsButton place={place} />
            <SavePlaceButton placeId={place.id} saved={place.viewerSaved} />
            <ShareButton url={absoluteUrl(env.siteUrl, paths.place(place.slug))} title={place.name} props={{ place_id: place.id }} label="Share" />
          </div>
        </div>
      </header>

      <div className="mt-10 grid gap-10 px-4 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:gap-12 md:px-0">
        <section aria-labelledby="about-heading" className="md:order-2">
          <h2 id="about-heading" className="type-eyebrow mb-3">About</h2>
          {place.description && <p className="text-[1.0625rem] leading-relaxed">{place.description}</p>}
          <dl className="mt-5 divide-y divide-separator rounded-2xl bg-muted px-4">
            {price && (
              <div className="flex items-start justify-between gap-4 py-3">
                <dt className="text-label-2">Price</dt>
                <dd className="text-right">
                  {price.symbol} <span className="text-label-2">({price.label} pp)</span>
                  {!place.priceVerified && <span className="block text-xs text-warning">Unverified — check before you go</span>}
                  {place.priceNote && <span className="block text-xs text-label-3">{place.priceNote}</span>}
                </dd>
              </div>
            )}
            {hours && (
              <div className="py-3">
                <dt className={`text-label-2 ${place.hoursVerified ? "" : "text-warning"}`}>{hours.label}</dt>
                <dd className="mt-1 whitespace-pre text-sm tabular-nums">{hours.lines.join("\n")}</dd>
              </div>
            )}
            {!hours && (
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-label-2">Hours</dt>
                <dd className="text-right text-label-3">Not listed yet</dd>
              </div>
            )}
            {place.websiteUrl && (
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-label-2">Website</dt>
                <dd><a href={place.websiteUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-accent">Visit <Icon name="external" size={14} /></a></dd>
              </div>
            )}
            {place.reservationUrl && (
              <div className="flex justify-between gap-4 py-3">
                <dt className="text-label-2">Reservations</dt>
                <dd><a href={place.reservationUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-accent">Book <Icon name="external" size={14} /></a></dd>
              </div>
            )}
          </dl>
        </section>

        <section aria-labelledby="posts-heading" className="md:order-1">
          <h2 id="posts-heading" className="type-title2 mb-5">
            {posts.items.length ? `Posts about ${place.name}` : "No posts yet"}
          </h2>
          <Suspense fallback={<MasonrySkeleton />}>
            {posts.items.length ? (
              <FeedGrid initial={posts.items} initialNextOffset={posts.nextOffset} filters={{}} scope={{ place: place.id }} maxColumns={3} />
            ) : (
              <EmptyState icon="image" title="Be the first to post" body="Been here? Share photos and tips so others know what to expect." action={{ href: "/create", label: "Create a post" }} />
            )}
          </Suspense>
        </section>
      </div>
    </div>
  );
}

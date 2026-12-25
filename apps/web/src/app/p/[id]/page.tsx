import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { absoluteUrl, budgetInfo, formatRelativeTime, occasionLabel, paths } from "@gala/core";
import { Avatar } from "@/components/avatar";
import { Carousel } from "@/components/carousel";
import { CollectionPicker } from "@/components/collection-picker";
import { Masonry } from "@/components/masonry";
import { PlaceRow } from "@/components/place-row";
import { ReportButton } from "@/components/report-button";
import { SampleBadge } from "@/components/sample-badge";
import { SaveButton } from "@/components/save-button";
import { ShareButton } from "@/components/share-button";
import { TrackView } from "@/components/track";
import { OwnerPostActions } from "./owner-actions";
import { getApi } from "@/lib/supabase/server";
import { env } from "@/lib/env";

type Props = { params: Promise<{ id: string }> };

const loadPost = cache(async (id: string) => {
  const { api } = await getApi();
  return api.post(id);
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const post = await loadPost(id);
  if (!post) return { title: "Post not found" };
  const description = post.caption.slice(0, 155) || `${post.category.name} on Gala`;
  const cover = post.media[0];
  return {
    title: post.title,
    description,
    alternates: { canonical: paths.post(post.id) },
    robots: post.status === "published" ? undefined : { index: false },
    openGraph: {
      type: "article",
      title: post.title,
      description,
      images: cover ? [{ url: cover.url, width: cover.width, height: cover.height }] : undefined,
    },
  };
}

const STATUS_COPY = {
  draft: { title: "Draft", body: "Only you can see this. Finish it and submit it for review when you're ready." },
  pending: { title: "In review", body: "Thanks for posting! A moderator will review it shortly. Only you can see it until then." },
  rejected: { title: "Not published", body: "A moderator didn't publish this post." },
  removed: { title: "Removed", body: "This post was removed by a moderator." },
} as const;

export default async function PostPage({ params }: Props) {
  const { id } = await params;
  const post = await loadPost(id);
  if (!post) notFound();
  const { api, user } = await getApi();
  const isOwner = user?.id === post.author.id;
  const budget = budgetInfo(post.budget);
  const more =
    post.places[0] && post.status === "published"
      ? (await api.searchPosts({}, { place: post.places[0].id, limit: 9 })).items.filter((p) => p.id !== post.id).slice(0, 8)
      : [];
  const shareUrl = absoluteUrl(env.siteUrl, paths.post(post.id));
  const status = post.status !== "published" ? STATUS_COPY[post.status] : null;

  return (
    <article className="mx-auto max-w-[1280px] md:px-8 md:pt-8">
      <TrackView event="post_opened" props={{ post_id: post.id }} />
      <div className="grid gap-6 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:gap-10 lg:gap-14">
        <div className="md:sticky md:top-24 md:self-start">
          <Carousel media={post.media} title={post.title} />
        </div>

        <div className="px-4 md:px-0 md:pt-2">
          {status && (
            <div role="status" className="mb-6 rounded-2xl bg-accent-soft p-4">
              <p className="font-semibold text-accent">{status.title}</p>
              <p className="mt-1 text-sm text-label-2">{status.body}</p>
              {post.rejectionReason && <p className="mt-2 text-sm">Reason: {post.rejectionReason}</p>}
            </div>
          )}

          <div className="flex items-center gap-3">
            <Link href={paths.profile(post.author.username)} className="pressable flex min-w-0 items-center gap-3">
              <Avatar name={post.author.displayName} url={post.author.avatarUrl} size={40} />
              <span className="min-w-0">
                <span className="flex items-center gap-2">
                  <span className="truncate font-semibold">{post.author.displayName}</span>
                  {post.author.isSample && <SampleBadge />}
                </span>
                <span className="block text-[0.8125rem] text-label-2">
                  @{post.author.username}
                  {post.publishedAt && (
                    <>
                      {" · "}
                      <time dateTime={post.publishedAt}>{formatRelativeTime(post.publishedAt)}</time>
                    </>
                  )}
                </span>
              </span>
            </Link>
          </div>

          <p className="type-eyebrow mt-7">{post.category.name}</p>
          <h1 className="type-title1 mt-2 text-balance">{post.title}</h1>
          {post.isSample && (
            <p className="mt-3 text-[0.8125rem] text-label-3">
              Sample post written for the Gala preview — not a real visit or review.
            </p>
          )}
          {post.caption && <div className="mt-5 whitespace-pre-line text-[1.0625rem] leading-[1.65] text-label">{post.caption}</div>}

          {(post.tags.length > 0 || post.occasions.length > 0 || budget) && (
            <ul className="mt-6 flex flex-wrap gap-2" aria-label="Tags">
              {budget && (
                <li>
                  <Link href={paths.search({ budget: budget.level })} className="chip pressable" title={`${budget.label} per person (indicative)`}>
                    {budget.symbol} <span className="text-label-2">{budget.label}</span>
                  </Link>
                </li>
              )}
              {post.occasions.map((o) => (
                <li key={o}>
                  <Link href={paths.search({ occasion: o as never })} className="chip pressable">{occasionLabel(o)}</Link>
                </li>
              ))}
              {post.tags.map((t) => (
                <li key={t}>
                  <Link href={paths.search({ tags: [t] })} className="chip pressable text-label-2">#{t}</Link>
                </li>
              ))}
            </ul>
          )}

          {post.status === "published" && (
            <div className="mt-8 flex flex-wrap items-start gap-2">
              <SaveButton postId={post.id} saved={post.viewerSaved} count={post.saveCount} variant="large" />
              <CollectionPicker postId={post.id} />
              <ShareButton url={shareUrl} title={post.title} props={{ post_id: post.id }} />
            </div>
          )}

          {post.places.length > 0 && (
            <section className="mt-10" aria-labelledby="places-heading">
              <h2 id="places-heading" className="type-eyebrow mb-3">
                {post.places.length === 1 ? "The place" : "Places in this post"}
              </h2>
              <div className="space-y-2">
                {post.places.map((p) => (
                  <PlaceRow key={p.id} place={p} />
                ))}
              </div>
            </section>
          )}

          <div className="mt-8 flex items-center justify-between border-t border-separator pt-4">
            {isOwner ? <OwnerPostActions postId={post.id} /> : <span />}
            {!isOwner && post.status === "published" && <ReportButton postId={post.id} signedIn={Boolean(user)} />}
          </div>
        </div>
      </div>

      {more.length > 0 && post.places[0] && (
        <section className="mt-16 px-4 md:px-0" aria-labelledby="more-heading">
          <div className="mb-5 flex items-end justify-between gap-4">
            <h2 id="more-heading" className="type-title2">More from {post.places[0].name}</h2>
            <Link href={paths.place(post.places[0].slug)} className="text-sm font-medium text-accent">See place</Link>
          </div>
          <Masonry posts={more} priorityCount={0} maxColumns={4} />
        </section>
      )}
    </article>
  );
}

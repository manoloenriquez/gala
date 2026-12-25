import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { paths } from "@gala/core";
import { Avatar } from "@/components/avatar";
import { CollectionCard } from "@/components/collection-card";
import { FeedGrid } from "@/components/feed-grid";
import { Icon } from "@/components/icon";
import { MasonrySkeleton } from "@/components/masonry";
import { SampleBadge } from "@/components/sample-badge";
import { EmptyState } from "@/components/states";
import { getApi } from "@/lib/supabase/server";

type Props = { params: Promise<{ username: string }>; searchParams: Promise<{ tab?: string }> };

const loadProfile = cache(async (username: string) => (await getApi()).api.profileByUsername(decodeURIComponent(username)));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const profile = await loadProfile(username);
  if (!profile) return { title: "Profile not found" };
  return {
    title: `${profile.displayName} (@${profile.username})`,
    description: profile.bio ?? `${profile.displayName}'s finds on Gala`,
    alternates: { canonical: paths.profile(profile.username) },
  };
}

const STATUS_LABEL = { draft: "Draft", pending: "In review", rejected: "Not published", removed: "Removed", published: "Published" };

export default async function ProfilePage({ params, searchParams }: Props) {
  const { username } = await params;
  const { tab } = await searchParams;
  const profile = await loadProfile(username);
  if (!profile) notFound();
  const { api, user } = await getApi();
  const isMe = user?.id === profile.id;
  const view = tab === "collections" ? "collections" : "posts";

  return (
    <div className="mx-auto max-w-[1440px] px-4 pt-8 md:px-8 md:pt-14">
      <header className="flex flex-col items-start gap-5 md:flex-row md:items-end md:gap-8">
        <Avatar name={profile.displayName} url={profile.avatarUrl} size={96} className="text-3xl" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="type-title1">{profile.displayName}</h1>
            {profile.isSample && <SampleBadge label="Sample creator" />}
          </div>
          <p className="mt-1 text-label-2">@{profile.username}</p>
          {profile.bio && <p className="mt-3 max-w-xl text-[1.0625rem]">{profile.bio}</p>}
          {profile.isSample && <p className="mt-2 text-[0.8125rem] text-label-3">A fictional profile with sample posts for the Gala preview.</p>}
        </div>
        {isMe && (
          <div className="flex gap-2">
            <Link href="/settings" className="pressable btn btn-secondary"><Icon name="edit" size={17} /> Edit profile</Link>
            <Link href="/create" className="pressable btn btn-primary"><Icon name="plus" size={17} /> New post</Link>
          </div>
        )}
      </header>

      <nav aria-label="Profile sections" className="mt-10 flex gap-6 border-b border-separator">
        {(["posts", "collections"] as const).map((t) => (
          <Link
            key={t}
            href={t === "posts" ? paths.profile(profile.username) : `${paths.profile(profile.username)}?tab=collections`}
            aria-current={view === t ? "page" : undefined}
            className={`-mb-px border-b-2 pb-3 text-[0.9375rem] font-semibold capitalize ${view === t ? "border-label text-label" : "border-transparent text-label-2 hover:text-label"}`}
          >
            {t}
          </Link>
        ))}
      </nav>

      <div className="pt-6">
        <Suspense key={view} fallback={<MasonrySkeleton />}>
          {view === "posts" ? <Posts profileId={profile.id} isMe={isMe} /> : <Collections profileId={profile.id} isMe={isMe} />}
        </Suspense>
      </div>
    </div>
  );

  async function Posts({ profileId, isMe }: { profileId: string; isMe: boolean }) {
    const [page, mine] = await Promise.all([
      api.searchPosts({ sort: "new" }, { author: profileId }),
      isMe ? api.myPosts() : Promise.resolve([]),
    ]);
    const unpublished = mine.filter((p) => p.status !== "published");
    return (
      <>
        {unpublished.length > 0 && (
          <section className="mb-10" aria-labelledby="mine-heading">
            <h2 id="mine-heading" className="type-eyebrow mb-3">Only visible to you</h2>
            <ul className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 md:mx-0 md:px-0">
              {unpublished.map((p) => (
                <li key={p.id} className="w-40 shrink-0">
                  <Link href={paths.post(p.id)} className="pressable block">
                    <div className="relative aspect-[3/4] overflow-hidden rounded-card bg-muted" style={{ background: p.cover?.color ?? undefined }}>
                      {p.cover && <Image src={p.cover.url} alt="" fill sizes="160px" className="object-cover opacity-80" />}
                      <span className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold ${p.status === "rejected" || p.status === "removed" ? "bg-danger text-white" : "bg-surface text-label"}`}>
                        {STATUS_LABEL[p.status]}
                      </span>
                    </div>
                    <p className="mt-2 line-clamp-2 text-sm font-medium">{p.title}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {page.items.length ? (
          <FeedGrid initial={page.items} initialNextOffset={page.nextOffset} filters={{ sort: "new" }} scope={{ author: profileId }} />
        ) : (
          <EmptyState
            icon="image"
            title={isMe ? "Share your first find" : "No posts yet"}
            body={isMe ? "Post photos and tips from places you love." : undefined}
            action={isMe ? { href: "/create", label: "Create a post" } : undefined}
          />
        )}
      </>
    );
  }

  async function Collections({ profileId, isMe }: { profileId: string; isMe: boolean }) {
    const collections = await api.collectionsFor(profileId);
    if (!collections.length) {
      return <EmptyState icon="collections" title={isMe ? "No collections yet" : "No public collections"} body={isMe ? "Save posts, then group them into collections." : undefined} action={isMe ? { href: "/saved", label: "Go to Saved" } : undefined} />;
    }
    return (
      <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
        {collections.map((c) => (
          <li key={c.id}><CollectionCard collection={c} /></li>
        ))}
      </ul>
    );
  }
}

import Image from "next/image";
import Link from "next/link";
import { cardAspectRatio, paths, type PostCard as PostCardData } from "@gala/core";
import { Avatar } from "./avatar";
import { SaveButton } from "./save-button";

export function PostCard({ post, priority = false, sizes }: { post: PostCardData; priority?: boolean; sizes?: string }) {
  const ratio = cardAspectRatio(post.cover?.width, post.cover?.height);
  return (
    <article className="group fade-in">
      <Link href={paths.post(post.id)} className="block rounded-[14px] focus-visible:outline-offset-4" aria-label={post.title}>
        <div
          className="relative overflow-hidden rounded-card"
          style={{ aspectRatio: String(ratio), background: post.cover?.color ?? "var(--surface-muted)" }}
        >
          {post.cover && (
            <Image
              src={post.cover.url}
              alt=""
              fill
              priority={priority}
              sizes={sizes ?? "(min-width: 1280px) 20vw, (min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"}
              className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02] motion-reduce:transition-none"
            />
          )}
          {post.mediaCount > 1 && (
            <span className="absolute right-2 top-2 rounded-full bg-black/45 px-1.5 py-0.5 text-[0.6875rem] font-semibold text-white backdrop-blur-sm">
              1/{post.mediaCount}
            </span>
          )}
          {post.isSample && (
            <span className="absolute left-2 top-2 rounded-full bg-black/45 px-2 py-0.5 text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-white backdrop-blur-sm">
              Sample
            </span>
          )}
        </div>
        <div className="px-0.5 pt-2.5">
          {post.place && (
            <p className="mb-0.5 truncate text-[0.75rem] font-medium text-label-2">
              {post.place.name}
              {post.place.neighborhood ? ` · ${post.place.neighborhood}` : ""}
            </p>
          )}
          <h3 className="line-clamp-2 text-[0.9375rem] font-semibold leading-[1.3] tracking-[-0.012em] text-label">
            {post.title}
          </h3>
        </div>
      </Link>
      <div className="flex items-center justify-between gap-2 px-0.5">
        <Link
          href={paths.profile(post.author.username)}
          className="flex min-h-11 min-w-0 items-center gap-1.5 text-[0.8125rem] text-label-2 hover:text-label"
        >
          <Avatar name={post.author.displayName} url={post.author.avatarUrl} size={20} />
          <span className="truncate">{post.author.displayName}</span>
        </Link>
        <SaveButton postId={post.id} saved={post.viewerSaved} count={post.saveCount} />
      </div>
    </article>
  );
}

export function PostCardSkeleton({ ratio = 0.75 }: { ratio?: number }) {
  return (
    <div aria-hidden>
      <div className="skeleton rounded-card" style={{ aspectRatio: String(ratio) }} />
      <div className="skeleton mt-3 h-3.5 w-4/5 rounded" />
      <div className="skeleton mt-2 h-3 w-2/5 rounded" />
    </div>
  );
}

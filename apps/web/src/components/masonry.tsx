import { cardAspectRatio, type PostCard as PostCardData } from "@gala/core";
import { PostCard, PostCardSkeleton } from "./post-card";

/**
 * Distribute cards into N columns, always appending to the shortest column. Heights are known
 * from image aspect ratios, so this is stable on the server and reading order stays ranked.
 */
export function distribute<T>(items: T[], columns: number, height: (item: T) => number): T[][] {
  const cols: T[][] = Array.from({ length: columns }, () => []);
  const heights = new Array<number>(columns).fill(0);
  for (const item of items) {
    let target = 0;
    for (let i = 1; i < columns; i++) if (heights[i]! < heights[target]! - 0.01) target = i;
    cols[target]!.push(item);
    heights[target]! += height(item);
  }
  return cols;
}

const cardHeight = (p: PostCardData) => 1 / cardAspectRatio(p.cover?.width, p.cover?.height) + 0.42;

// One layout per breakpoint; only the visible one is in the accessibility tree.
const ALL_LAYOUTS = [
  { cols: 2, show: "grid grid-cols-2 gap-x-3", hide: "md:hidden", sizes: "50vw" },
  { cols: 3, show: "hidden md:grid md:grid-cols-3 md:gap-x-5", hide: "lg:hidden", sizes: "33vw" },
  { cols: 4, show: "hidden lg:grid lg:grid-cols-4 lg:gap-x-6", hide: "xl:hidden", sizes: "25vw" },
  { cols: 5, show: "hidden xl:grid xl:grid-cols-5 xl:gap-x-6", hide: "", sizes: "(min-width: 1440px) 280px, 20vw" },
];

function layoutsFor(maxColumns: number) {
  const list = ALL_LAYOUTS.filter((l) => l.cols <= maxColumns);
  return list.map((l, i) => ({
    cols: l.cols,
    className: i === list.length - 1 ? l.show : `${l.show} ${l.hide}`,
    sizes: i === list.length - 1 && maxColumns < 5 ? `${Math.round(60 / l.cols)}vw` : l.sizes,
  }));
}
const LAYOUTS = layoutsFor(5);

export function Masonry({
  posts,
  priorityCount = 4,
  maxColumns = 5,
}: {
  posts: PostCardData[];
  priorityCount?: number;
  maxColumns?: number;
}) {
  return (
    <>
      {layoutsFor(maxColumns).map((layout) => (
        <div key={layout.cols} className={layout.className}>
          {distribute(posts, layout.cols, cardHeight).map((col, i) => (
            <div key={i} className="flex min-w-0 flex-col gap-5 md:gap-7">
              {col.map((p) => (
                <PostCard key={p.id} post={p} sizes={layout.sizes} priority={posts.indexOf(p) < priorityCount} />
              ))}
            </div>
          ))}
        </div>
      ))}
    </>
  );
}

const SKELETON_RATIOS = [0.75, 1, 0.8, 0.66, 1.1, 0.75, 0.9, 0.7, 1, 0.8];

export function MasonrySkeleton({ count = 10 }: { count?: number }) {
  const items = SKELETON_RATIOS.slice(0, count).map((ratio, i) => ({ ratio, i }));
  return (
    <div role="status" aria-label="Loading posts">
      {LAYOUTS.map((layout) => (
        <div key={layout.cols} className={layout.className}>
          {distribute(items, layout.cols, (x) => 1 / x.ratio).map((col, i) => (
            <div key={i} className="flex flex-col gap-6">
              {col.map((x) => (
                <PostCardSkeleton key={x.i} ratio={x.ratio} />
              ))}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

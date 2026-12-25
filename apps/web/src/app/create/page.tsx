import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getApi, getViewer } from "@/lib/supabase/server";
import { Composer, type ComposerInitial } from "./composer";

export const metadata: Metadata = { title: "New post", robots: { index: false } };

type Props = { searchParams: Promise<{ edit?: string }> };

export default async function CreatePage({ searchParams }: Props) {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/create");
  const { edit } = await searchParams;
  const { api } = await getApi();
  const [categories, neighborhoods] = await Promise.all([api.categories(), api.neighborhoods()]);

  let initial: ComposerInitial | null = null;
  if (edit) {
    const post = await api.post(edit);
    if (post && post.author.id === viewer.user.id && ["draft", "pending", "rejected"].includes(post.status)) {
      initial = {
        postId: post.id,
        title: post.title,
        caption: post.caption,
        categoryId: post.category.id,
        occasions: post.occasions,
        budget: post.budget,
        tags: post.tags,
        places: post.places.map((p) => ({ id: p.id, name: p.name, neighborhood: p.neighborhood?.name ?? null })),
        media: post.media.map((m) => ({ storagePath: m.storagePath, url: m.url, width: m.width, height: m.height, altText: m.altText ?? "" })),
      };
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 pt-8 md:px-8 md:pt-12">
      {viewer.suspendedAt ? (
        <p role="alert" className="rounded-xl bg-accent-soft p-4">Posting is paused on your account.</p>
      ) : (
        <Composer userId={viewer.user.id} categories={categories} neighborhoods={neighborhoods} initial={initial} />
      )}
    </div>
  );
}

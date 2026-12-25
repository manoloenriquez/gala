import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getViewer } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Moderation", robots: { index: false, follow: false } };

/** UI gate only — every moderation read and write is also enforced by RLS / is_moderator() in Postgres. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/admin");
  if (!viewer.isModerator) notFound();
  return <div className="mx-auto max-w-[1200px] px-4 pt-8 md:px-8 md:pt-12">{children}</div>;
}

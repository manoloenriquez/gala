import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getApi } from "@/lib/supabase/server";
import { AuthForm } from "./auth-form";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

type Props = { searchParams: Promise<{ next?: string; mode?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const { next, mode } = await searchParams;
  const safe = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
  const { user } = await getApi();
  if (user) redirect(safe);
  return (
    <div className="mx-auto grid max-w-5xl gap-12 px-4 pb-16 pt-10 md:grid-cols-2 md:items-center md:px-8 md:pt-20">
      <section>
        <p className="type-eyebrow">Welcome to Gala</p>
        <h1 className="type-display mt-3">Keep the places you want to try.</h1>
        <ul className="mt-8 space-y-4 text-[1.0625rem]">
          {[
            ["Save anything", "Bookmark posts and places in one tap."],
            ["Plan with collections", "Group spots into lists — keep them private or share a link."],
            ["Share what you find", "Post your own photos and tips for the community."],
          ].map(([t, b]) => (
            <li key={t} className="flex gap-3">
              <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
              <span>
                <span className="font-semibold">{t}.</span> <span className="text-label-2">{b}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-sm text-label-3">Browsing is always free and doesn&apos;t need an account.</p>
      </section>
      <section className="rounded-[24px] bg-surface p-6 shadow-[var(--shadow-float)] md:p-8">
        <AuthForm next={safe} initialMode={mode === "signup" ? "signup" : "signin"} />
      </section>
    </div>
  );
}

import Link from "next/link";
import { getViewer } from "@/lib/supabase/server";
import { Avatar } from "./avatar";
import { Icon } from "./icon";
import { HeaderSearch } from "./header-search";
import { NavLink } from "./nav-link";
import { Wordmark } from "./wordmark";

export async function SiteHeader() {
  const viewer = await getViewer();
  return (
    <header className="chrome sticky top-0 z-40 border-b border-separator">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-4 px-4 md:gap-6 md:px-8">
        <Wordmark />
        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          <NavLink href="/">Discover</NavLink>
          <NavLink href="/search">Explore</NavLink>
          {viewer && <NavLink href="/saved">Saved</NavLink>}
          {viewer?.isModerator && <NavLink href="/admin">Moderation</NavLink>}
        </nav>
        <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-2 md:max-w-md">
          <HeaderSearch />
        </div>
        <div className="hidden items-center gap-2 md:flex">
          {viewer ? (
            <>
              <Link href="/create" className="pressable btn btn-primary !min-h-10 !px-4">
                <Icon name="plus" size={18} /> Post
              </Link>
              <Link
                href={`/u/${viewer.profile.username}`}
                className="pressable rounded-full p-1"
                aria-label={`Your profile, ${viewer.profile.displayName}`}
              >
                <Avatar name={viewer.profile.displayName} url={viewer.profile.avatarUrl} size={34} />
              </Link>
            </>
          ) : (
            <Link href="/login" className="pressable btn btn-secondary !min-h-10">
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

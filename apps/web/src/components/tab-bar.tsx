"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { IconName } from "@gala/brand";
import { Icon } from "./icon";

/** Phone-width bottom navigation (hidden ≥ md). Translucent; content scrolls beneath it. */
export function TabBar({ username }: { username: string | null }) {
  const pathname = usePathname();
  const tabs: { href: string; label: string; icon: IconName; match: (p: string) => boolean }[] = [
    { href: "/", label: "Discover", icon: "discover", match: (p) => p === "/" },
    { href: "/search", label: "Explore", icon: "search", match: (p) => p.startsWith("/search") },
    { href: username ? "/create" : "/login?next=/create", label: "Post", icon: "create", match: (p) => p.startsWith("/create") },
    { href: username ? "/saved" : "/login?next=/saved", label: "Saved", icon: "bookmark", match: (p) => p.startsWith("/saved") || p.startsWith("/c/") },
    { href: username ? `/u/${username}` : "/login", label: username ? "Profile" : "Sign in", icon: "profile", match: (p) => (username ? p === `/u/${username}` : p.startsWith("/login")) || p.startsWith("/settings") },
  ];
  if (pathname.startsWith("/admin")) return null;
  return (
    <nav aria-label="Tabs" className="chrome fixed inset-x-0 bottom-0 z-40 border-t border-separator pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="mx-auto grid h-14 max-w-md grid-cols-5">
        {tabs.map((t) => {
          const active = t.match(pathname);
          return (
            <li key={t.label}>
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`pressable flex h-full flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-medium ${active ? "text-label" : "text-label-3"}`}
              >
                <Icon name={t.icon} size={23} strokeWidth={active ? 2 : 1.75} />
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

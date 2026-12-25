"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`pressable rounded-full px-3.5 py-2 text-[0.9375rem] font-medium ${active ? "bg-muted text-label" : "text-label-2 hover:text-label"}`}
    >
      {children}
    </Link>
  );
}

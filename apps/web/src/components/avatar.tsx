import Image from "next/image";
import { avatarTint, initials } from "@gala/core";

export function Avatar({
  name,
  url,
  size = 28,
  className = "",
}: {
  name: string;
  url: string | null;
  size?: number;
  className?: string;
}) {
  if (url) {
    return (
      <Image
        src={url}
        alt=""
        width={size}
        height={size}
        className={`shrink-0 rounded-full object-cover ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-[#1c1a17] ${className}`}
      style={{ width: size, height: size, background: avatarTint(name), fontSize: Math.max(10, size * 0.38) }}
    >
      {initials(name)}
    </span>
  );
}

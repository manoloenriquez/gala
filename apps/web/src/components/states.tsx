import Link from "next/link";
import type { IconName } from "@gala/brand";
import { Icon } from "./icon";

export function EmptyState({
  icon = "discover",
  title,
  body,
  action,
}: {
  icon?: IconName;
  title: string;
  body?: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center px-6 py-20 text-center">
      <span className="mb-5 inline-flex size-14 items-center justify-center rounded-full bg-muted text-label-2">
        <Icon name={icon} size={26} />
      </span>
      <h2 className="type-title2">{title}</h2>
      {body && <p className="mt-2 text-label-2">{body}</p>}
      {action && (
        <Link href={action.href} className="pressable btn btn-secondary mt-6">
          {action.label}
        </Link>
      )}
    </div>
  );
}

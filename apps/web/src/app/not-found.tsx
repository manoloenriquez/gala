import { EmptyState } from "@/components/states";

export default function NotFound() {
  return (
    <EmptyState
      icon="search"
      title="We couldn't find that"
      body="It may have been removed, made private, or the link is mistyped."
      action={{ href: "/", label: "Back to Discover" }}
    />
  );
}

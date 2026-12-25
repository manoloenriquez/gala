/** Labels demo content so it is never mistaken for real community posts or businesses. */
export function SampleBadge({ label = "Sample", className = "" }: { label?: string; className?: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[0.6875rem] font-semibold uppercase tracking-[0.05em] text-label-2 ${className}`}
      title="Demo content for the Gala preview — not a real review or business"
    >
      {label}
    </span>
  );
}

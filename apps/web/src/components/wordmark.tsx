import Link from "next/link";

/** The Gala wordmark: lowercase Instrument Serif italic with a laterite dot. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`pressable inline-flex items-baseline font-serif text-[1.75rem] italic leading-none tracking-[-0.02em] ${className}`} aria-label="Gala — home">
      gala<span className="text-accent not-italic">.</span>
    </Link>
  );
}

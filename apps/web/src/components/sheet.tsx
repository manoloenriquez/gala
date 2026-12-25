"use client";
import { useEffect, useRef } from "react";
import { Icon } from "./icon";

/**
 * Modal sheet built on <dialog>: focus trapping, Esc and inert background come from the platform.
 * Bottom sheet on phones, centered panel on larger screens.
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="sheet-title"
      className="fixed inset-x-0 bottom-0 top-auto m-0 mx-auto max-h-[85dvh] w-full max-w-none overflow-hidden rounded-t-[24px] bg-surface p-0 text-label shadow-[var(--shadow-float)] backdrop:bg-[var(--scrim)] open:animate-[fade-in_220ms_var(--ease-out-soft)] md:bottom-auto md:top-1/2 md:max-w-md md:-translate-y-1/2 md:rounded-[24px]"
    >
      <div className="flex items-center justify-between px-5 pb-2 pt-4">
        <h2 id="sheet-title" className="text-[1.0625rem] font-semibold">{title}</h2>
        <button type="button" onClick={onClose} className="pressable -mr-2 inline-flex size-11 items-center justify-center rounded-full text-label-2 hover:bg-muted" aria-label="Close">
          <Icon name="close" size={20} />
        </button>
      </div>
      <div className="max-h-[70dvh] overflow-y-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
    </dialog>
  );
}

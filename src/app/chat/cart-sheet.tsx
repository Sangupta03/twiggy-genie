"use client";

// Phones only: a cart bar at the bottom of the screen. Tapping it opens a sheet.
// <dialog> is part of the browser. It handles Esc and the keyboard for us.

import { useRef, type ReactNode } from "react";

type Props = { itemCount: number; total: number; children: ReactNode };

export function CartSheet({ itemCount, total, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  return (
    <div className="lg:hidden">
      <button
        className="fixed inset-x-0 bottom-0 flex cursor-pointer justify-between rounded-t-2xl bg-leaf px-5 py-4 font-semibold text-surface focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-turmeric"
        onClick={() => dialog.current?.showModal()}
      >
        <span>View cart ({itemCount})</span>
        <span>₹{total}</span>
      </button>

      <dialog
        ref={dialog}
        aria-label="Your cart"
        className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[85dvh] w-full max-w-none overflow-y-auto rounded-t-2xl bg-background p-4 text-ink backdrop:bg-ink/60"
        // The dark area around the sheet counts as the dialog itself.
        onClick={(event) => event.target === dialog.current && close()}
      >
        <div className="mb-2 flex justify-end">
          <button className="cursor-pointer px-2 py-1 underline" onClick={close}>Close</button>
        </div>
        {children}
      </dialog>
    </div>
  );
}

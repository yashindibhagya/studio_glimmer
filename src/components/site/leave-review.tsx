"use client";

import { useEffect, useState } from "react";
import { MessageSquarePlus, X } from "lucide-react";
import { ReviewForm } from "./review-form";

/** "Leave a comment" button that opens the review form in a pop-up. */
export function LeaveReview({
  products = [],
  product,
  className = "",
}: {
  products?: string[];
  product?: { id: string; name: string };
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`btn-primary ${className}`}>
        <MessageSquarePlus className="size-4" /> Leave a comment
      </button>

      {/* Kept mounted while closed so a half-written review isn't lost. */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Leave a review"
        hidden={!open}
        className="fixed inset-0 z-50 overflow-y-auto bg-black/60 p-4 backdrop-blur-sm sm:p-8"
        onClick={() => setOpen(false)}
      >
        <div
          className="bg-ivory border-line relative mx-auto my-4 max-w-2xl text-left rounded-[2rem] border p-6 shadow-2xl sm:my-10 sm:p-10"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="text-muted hover:text-bronze absolute top-5 right-5 rounded-full p-2"
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
          <ReviewForm products={products} product={product} onClose={() => setOpen(false)} />
        </div>
      </div>
    </>
  );
}

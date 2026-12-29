"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

/** Small thumbnails of a review's photos; tapping one opens it full size. */
export function ReviewPhotos({ images, name }: { images: string[]; name?: string }) {
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((i) => (i === null ? i : (i + 1) % images.length));
      if (e.key === "ArrowLeft") setOpen((i) => (i === null ? i : (i - 1 + images.length) % images.length));
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, images.length]);

  if (images.length === 0) return null;
  const label = (i: number) => `Photo ${i + 1} from ${name || "a customer"}`;

  return (
    <>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {images.map((src, i) => (
          <button
            key={src}
            type="button"
            onClick={() => setOpen(i)}
            className="bg-blush relative size-20 overflow-hidden rounded-2xl ring-rose/50 transition hover:ring-2"
            aria-label={`Open ${label(i).toLowerCase()}`}
          >
            <Image src={src} alt={label(i)} fill sizes="80px" className="object-cover" />
          </button>
        ))}
      </div>

      {open !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={label(open)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setOpen(null)}
        >
          <div className="relative h-[80vh] w-full max-w-3xl" onClick={(e) => e.stopPropagation()}>
            <Image src={images[open]} alt={label(open)} fill sizes="(min-width:768px) 768px, 100vw" className="object-contain" />
          </div>
          <button type="button" onClick={() => setOpen(null)} className="absolute top-4 right-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/25" aria-label="Close photo">
            <X className="size-5" />
          </button>
          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setOpen((open - 1 + images.length) % images.length); }}
                className="absolute left-3 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
                aria-label="Previous photo"
              >
                <ChevronLeft className="size-6" />
              </button>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setOpen((open + 1) % images.length); }}
                className="absolute right-3 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
                aria-label="Next photo"
              >
                <ChevronRight className="size-6" />
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}

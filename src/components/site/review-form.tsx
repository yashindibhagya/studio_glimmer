"use client";

import { startTransition, useActionState, useState } from "react";
import { ImagePlus, Loader2, Star, X } from "lucide-react";
import { submitReview, type ReviewFormState } from "@/app/(site)/reviews/actions";
import { compressImage } from "@/lib/compress-image";
import { Sparkle } from "./ornaments";

const MAX_PHOTOS = 3;
type Preview = { blob: Blob; url: string };

export function ReviewForm({
  products,
  product,
  onClose,
}: {
  products: string[];
  /** When set, the review is for this product and the "what did you get" field is hidden. */
  product?: { id: string; name: string };
  onClose?: () => void;
}) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [previews, setPreviews] = useState<Preview[]>([]);
  const [imgError, setImgError] = useState("");
  const [compressing, setCompressing] = useState(false);

  const [state, action, pending] = useActionState<ReviewFormState, FormData>(
    async (prev, formData) => {
      formData.delete("images-picker");
      previews.forEach((p, i) => formData.append("images", p.blob, `review-${i}.webp`));
      const result = await submitReview(prev, formData);
      if (result.ok) {
        previews.forEach((p) => URL.revokeObjectURL(p.url));
        setPreviews([]);
      }
      return result;
    },
    { ok: false },
  );

  const onPick = async (files: FileList | null) => {
    if (!files?.length) return;
    setImgError("");
    setCompressing(true);
    try {
      const next: Preview[] = [];
      for (const f of Array.from(files).slice(0, MAX_PHOTOS - previews.length)) {
        const blob = await compressImage(f, 1400, 0.8);
        next.push({ blob, url: URL.createObjectURL(blob) });
      }
      setPreviews((p) => [...p, ...next]);
    } catch (e) {
      setImgError(e instanceof Error ? e.message : "Could not read that image.");
    } finally {
      setCompressing(false);
    }
  };

  if (state.ok) {
    return (
      <div className="flex flex-col items-center py-10 text-center">
        <div className="bg-rose-gold flex size-16 items-center justify-center rounded-full">
          <Sparkle className="size-7 text-white" />
        </div>
        <h2 className="font-display text-bronze mt-6 text-4xl">Thank you!</h2>
        <p className="text-muted mt-3 max-w-sm leading-relaxed">
          Your review means so much to us. It will appear on this page once we&apos;ve had a look at it.
        </p>
        {onClose && (
          <button type="button" onClick={onClose} className="btn-outline mt-8">Close</button>
        )}
      </div>
    );
  }

  const err = state.fieldErrors ?? {};
  const shown = hover || rating;

  return (
    <form
      className="space-y-5"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
    >
      <div>
        <h2 className="font-display text-bronze text-3xl">Leave a review</h2>
        {product && <p className="text-muted mt-1 text-sm">for {product.name}</p>}
      </div>
      {product && <input type="hidden" name="productId" value={product.id} />}

      {/* Spam trap: hidden from people, ticked by bots. */}
      <div className="absolute -left-[9999px]" aria-hidden>
        <input type="checkbox" name="sg_trap" tabIndex={-1} />
      </div>

      <div>
        <span className="field-label">Your rating *</span>
        <div className="flex gap-1" role="radiogroup" aria-label="Your rating" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
              onClick={() => setRating(n)}
              onMouseEnter={() => setHover(n)}
              className="p-0.5"
            >
              <Star className={`size-8 transition ${n <= shown ? "fill-rose text-rose" : "text-line"}`} strokeWidth={1.2} />
            </button>
          ))}
        </div>
        <input type="hidden" name="rating" value={rating} />
        {err.rating && <span role="alert" className="mt-1.5 block text-xs text-red-700 dark:text-red-400">{err.rating}</span>}
      </div>

      <div className={`grid gap-5 ${product ? "" : "sm:grid-cols-2"}`}>
        <Field label="Your name *" error={err.name}>
          <input name="name" className="field" autoComplete="name" required maxLength={60} />
        </Field>
        {!product && <Field label="What did you get? (optional)">
          <input name="product" className="field" list="review-products" maxLength={120} placeholder="e.g. Name tumbler" />
          <datalist id="review-products">
            {products.map((p) => <option key={p} value={p} />)}
          </datalist>
        </Field>}
      </div>

      <Field label="Your comment *" error={err.text}>
        <textarea
          name="text"
          className="field min-h-32 resize-y"
          placeholder="How did you like your piece? Tell other customers about it…"
          required
          maxLength={600}
        />
      </Field>

      <div>
        <span className="field-label">Photos of your piece (optional, up to {MAX_PHOTOS})</span>
        <div className="flex flex-wrap gap-3">
          {previews.map((p, i) => (
            <div key={p.url} className="relative size-24 overflow-hidden rounded-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt={`Your photo ${i + 1}`} className="size-full object-cover" />
              <button
                type="button"
                onClick={() => {
                  URL.revokeObjectURL(p.url);
                  setPreviews((all) => all.filter((x) => x !== p));
                }}
                className="bg-black/70 absolute top-1 right-1 rounded-full p-1 text-white"
                aria-label={`Remove photo ${i + 1}`}
              >
                <X className="size-3" />
              </button>
            </div>
          ))}
          {previews.length < MAX_PHOTOS && (
            <label className="border-rose/50 text-rose hover:bg-blush/50 flex size-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-dashed text-xs transition">
              {compressing ? <Loader2 className="size-5 animate-spin" /> : <ImagePlus className="size-5" strokeWidth={1.4} />}
              Add photo
              <input
                name="images-picker"
                type="file"
                accept="image/*,.heic,.heif"
                multiple
                className="sr-only"
                onChange={(e) => {
                  onPick(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
          )}
        </div>
        {imgError && <p className="mt-2 text-sm text-red-700 dark:text-red-400">{imgError}</p>}
      </div>

      {state.error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{state.error}</p>
      )}

      <button type="submit" className="btn-primary w-full" disabled={pending || compressing}>
        {pending ? <><Loader2 className="size-4 animate-spin" /> Sending…</> : "Post my review"}
      </button>
      <p className="text-muted text-center text-xs">Reviews appear once they&apos;ve been checked.</p>
    </form>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="field-label">{label}</span>
      {children}
      {error && <span className="mt-1.5 block text-xs text-red-700 dark:text-red-400">{error}</span>}
    </label>
  );
}

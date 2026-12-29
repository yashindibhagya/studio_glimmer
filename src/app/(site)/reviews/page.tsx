import type { Metadata } from "next";
import { Star } from "lucide-react";
import { getProducts, getReviews } from "@/lib/data";
import { ReviewList } from "@/components/site/review-list";
import { LeaveReview } from "@/components/site/leave-review";
import { Sparkle, SparkleRule } from "@/components/site/ornaments";

export const metadata: Metadata = {
  title: "Reviews",
  description: "Read what Studio Glimmer customers say about their pieces, and share your own review with photos.",
};

export default async function ReviewsPage() {
  const [reviews, products] = await Promise.all([getReviews(), getProducts()]);
  const productNames = products.map((p) => p.name);
  const average = reviews.length ? reviews.reduce((n, r) => n + r.rating, 0) / reviews.length : 0;
  const withPhotos = reviews.filter((r) => r.images?.length).length;

  return (
    <div className="mx-auto max-w-7xl px-4 pt-10 pb-24 sm:px-8 lg:pt-14">
      <header className="text-center">
        <p className="eyebrow mb-3">Kind words</p>
        <h1 className="font-display text-bronze text-5xl sm:text-6xl">
          <span className="font-script text-rose-gold mr-3 text-6xl sm:text-7xl">Customer</span>Reviews
        </h1>
        <SparkleRule className="mt-5" />
      </header>

      {reviews.length > 0 ? (
        <>
          <div className="mt-10 flex flex-col items-center gap-3 text-center">
            <div className="flex items-center gap-3">
              <span className="font-display text-bronze text-5xl">{average.toFixed(1)}</span>
              <div className="flex gap-1" aria-label={`Average ${average.toFixed(1)} out of 5 stars`}>
                {Array.from({ length: 5 }, (_, i) => (
                  <Star key={i} className={`size-5 ${i < Math.round(average) ? "fill-rose text-rose" : "text-line"}`} strokeWidth={1.2} />
                ))}
              </div>
            </div>
            <p className="text-muted text-sm">
              From {reviews.length} review{reviews.length === 1 ? "" : "s"}
              {withPhotos > 0 && ` · ${withPhotos} with photos`}
            </p>
          </div>

          <ReviewList reviews={reviews} />

          <div className="bg-ivory border-line mt-20 flex flex-col items-center rounded-[2rem] border px-6 py-12 text-center">
            <p className="font-display text-bronze text-3xl sm:text-4xl">Got a piece from us?</p>
            <p className="text-muted mt-3 max-w-md leading-relaxed">
              We&apos;d love to hear how you like it — and see it in action! Share your thoughts and a photo or two.
            </p>
            <LeaveReview products={productNames} className="mt-8" />
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center gap-4 py-20 text-center">
          <Sparkle className="text-rose-light size-8" />
          <p className="font-display text-bronze text-2xl">No reviews yet</p>
          <p className="text-muted text-sm">Got a piece from us? Be the first to share how you like it.</p>
          <LeaveReview products={productNames} className="mt-2" />
        </div>
      )}
    </div>
  );
}

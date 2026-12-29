import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronRight } from "lucide-react";
import { Star } from "lucide-react";
import { getCategories, getProductBySlug, getProductReviews, getProducts, getSettings } from "@/lib/data";
import { LeaveReview } from "@/components/site/leave-review";
import { ReviewList } from "@/components/site/review-list";
import { ProductDetail } from "@/components/site/product-detail";
import { ProductCard } from "@/components/site/product-card";
import { SectionTitle } from "@/components/site/ornaments";

export async function generateMetadata({ params }: PageProps<"/product/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product not found" };
  return {
    title: product.name,
    description: product.description.slice(0, 160),
    openGraph: product.images[0] ? { images: [product.images[0]] } : undefined,
  };
}

export default function ProductPage(props: PageProps<"/product/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={props.params} />
    </Suspense>
  );
}

async function ProductContent({ params }: Pick<PageProps<"/product/[slug]">, "params">) {
  const { slug } = await params;
  const [product, categories, products, settings] = await Promise.all([
    getProductBySlug(slug),
    getCategories(),
    getProducts(),
    getSettings(),
  ]);
  if (!product) notFound();
  const reviews = await getProductReviews({ id: product.id, name: product.name });
  const average = reviews.length ? reviews.reduce((n, r) => n + r.rating, 0) / reviews.length : 0;

  const category = categories.find((c) => c.id === product.categoryId);
  const related = products
    .filter((p) => p.id !== product.id && p.categoryId === product.categoryId)
    .concat(products.filter((p) => p.id !== product.id && p.categoryId !== product.categoryId && p.featured))
    .slice(0, 4)
    .map((p) => ({ ...p, categoryName: categories.find((c) => c.id === p.categoryId)?.name }));

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 pb-24 sm:px-8">
      <nav aria-label="Breadcrumb" className="text-muted flex items-center gap-1.5 text-xs">
        <Link href="/" className="hover:text-rose">Home</Link>
        <ChevronRight className="size-3" />
        <Link href="/shop" className="hover:text-rose">Shop</Link>
        {category && (
          <>
            <ChevronRight className="size-3" />
            <Link href={`/shop?category=${category.slug}`} className="hover:text-rose">{category.name}</Link>
          </>
        )}
      </nav>

      <ProductDetail
        key={product.id}
        product={product}
        categoryName={category?.name}
        whatsappNumber={settings.whatsappNumber}
        rating={reviews.length ? { average, count: reviews.length } : undefined}
      />

      <section id="reviews" className="mt-28 scroll-mt-28">
        <SectionTitle eyebrow="Kind words" script="Customer" title="Reviews" />
        {reviews.length > 0 ? (
          <>
            <div className="mt-8 flex flex-col items-center gap-2 text-center">
              <div className="flex items-center gap-3">
                <span className="font-display text-bronze text-4xl">{average.toFixed(1)}</span>
                <Stars value={average} />
              </div>
              <p className="text-muted text-sm">From {reviews.length} review{reviews.length === 1 ? "" : "s"} of this piece</p>
            </div>
            <ReviewList reviews={reviews} />
          </>
        ) : (
          <p className="text-muted mt-8 text-center">No reviews of this piece yet — bought one? Be the first to share it.</p>
        )}
        <div className="mt-10 text-center">
          <LeaveReview product={{ id: product.id, name: product.name }} />
        </div>
      </section>

      {related.length > 0 && (
        <section className="mt-28">
          <SectionTitle eyebrow="You may also love" script="More" title="Sparkle" />
          <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-12 sm:gap-x-6 lg:grid-cols-4">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  );
}

function Stars({ value }: { value: number }) {
  return (
    <div className="flex gap-1" aria-label={`Average ${value.toFixed(1)} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} className={`size-5 ${i < Math.round(value) ? "fill-rose text-rose" : "text-line"}`} strokeWidth={1.2} />
      ))}
    </div>
  );
}

function ProductSkeleton() {
  return (
    <div className="mx-auto grid max-w-7xl gap-12 px-4 pt-14 pb-24 sm:px-8 lg:grid-cols-2">
      <div className="bg-blush/60 aspect-[4/5] animate-pulse rounded-t-full rounded-b-[2rem]" />
      <div className="space-y-4 pt-8">
        <div className="bg-blush/60 h-4 w-24 animate-pulse rounded" />
        <div className="bg-blush/60 h-12 w-3/4 animate-pulse rounded" />
        <div className="bg-blush/60 h-6 w-32 animate-pulse rounded" />
      </div>
    </div>
  );
}

import { requireAdmin } from "@/lib/auth";
import { ensureSeeded } from "@/lib/data";
import { store } from "@/lib/store";
import { PageHeader } from "@/components/admin/ui";
import { ReviewManager } from "@/components/admin/review-manager";

export const metadata = { title: "Reviews" };

export default async function ReviewsAdminPage() {
  await requireAdmin();
  await ensureSeeded();
  const all = (await store.list("reviews")).sort((a, b) => a.sortOrder - b.sortOrder);
  // Customer reviews waiting for approval go on top, newest first.
  const pending = all.filter((r) => r.fromCustomer && !r.visible).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const reviews = all.filter((r) => !pending.includes(r));
  return (
    <>
      <PageHeader title="Reviews" description="Customer testimonials shown on the Reviews page, and the first 3 on the homepage and Gallery page. Reviews customers leave on the website wait here until you approve them." />
      <ReviewManager reviews={reviews} pending={pending} />
    </>
  );
}

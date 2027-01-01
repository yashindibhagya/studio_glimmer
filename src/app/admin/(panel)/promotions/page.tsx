import { requireAdmin } from "@/lib/auth";
import { todayKey } from "@/lib/orders";
import { store } from "@/lib/store";
import { PageHeader } from "@/components/admin/ui";
import { PromotionManager } from "@/components/admin/promotion-manager";

export const metadata = { title: "Promotions" };

export default async function PromotionsPage() {
  await requireAdmin();
  const [promotions, orders] = await Promise.all([store.list("promotions"), store.list("orders")]);
  return (
    <>
      <PageHeader
        title="Promotions"
        description="Record what you spend on promoting the shop on Facebook, WhatsApp, Instagram and TikTok. Only you can see this."
      />
      <PromotionManager
        promotions={promotions.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))}
        orders={orders}
        today={todayKey()}
      />
    </>
  );
}

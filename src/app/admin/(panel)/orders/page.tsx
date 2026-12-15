import { requireAdmin } from "@/lib/auth";
import { todayKey } from "@/lib/orders";
import { store } from "@/lib/store";
import { PageHeader } from "@/components/admin/ui";
import { OrderManager } from "@/components/admin/order-manager";

export const metadata = { title: "Orders & earnings" };

export default async function OrdersPage() {
  await requireAdmin();
  const [orders, products] = await Promise.all([store.list("orders"), store.list("products")]);
  return (
    <>
      <PageHeader
        title="Orders & Earnings"
        description="Record each order you get, what it cost you and what the customer has paid. Only you can see this."
      />
      <OrderManager
        orders={orders.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))}
        products={products.map((p) => ({ name: p.name, price: p.price }))}
        today={todayKey()}
      />
    </>
  );
}

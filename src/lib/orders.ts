import type { Order, OrderStatus } from "@/lib/types";

export const ORDER_STATUSES: { value: OrderStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "in_progress", label: "In progress" },
  { value: "ready", label: "Ready" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

export const PAYMENT_METHODS = ["Bank transfer", "Cash", "Cash on delivery", "Other"] as const;

export type PaymentState = "unpaid" | "advance" | "paid";

export const PAYMENT_LABELS: Record<PaymentState, string> = {
  unpaid: "Not paid",
  advance: "Advance paid",
  paid: "Fully paid",
};

type Money = Pick<Order, "items" | "deliveryCharge" | "deliveryCost" | "otherCosts" | "discount" | "payments">;

/** Every figure for one order. All amounts in LKR. */
export function orderTotals(o: Money) {
  const itemsTotal = o.items.reduce((s, i) => s + i.price * i.qty, 0);
  const materialCost = o.items.reduce((s, i) => s + i.cost * i.qty, 0);
  /** What the customer pays in all. */
  const total = Math.max(0, itemsTotal + o.deliveryCharge - o.discount);
  /** What the order costs you in all. */
  const costs = materialCost + o.deliveryCost + o.otherCosts;
  const profit = total - costs;
  const paid = o.payments.reduce((s, p) => s + p.amount, 0);
  const balance = Math.max(0, total - paid);
  const payment: PaymentState = paid <= 0 ? "unpaid" : paid < total ? "advance" : "paid";
  return {
    itemsTotal,
    materialCost,
    total,
    costs,
    profit,
    /** Profit as a share of the order total, 0–100. */
    margin: total > 0 ? Math.round((profit / total) * 100) : 0,
    paid,
    balance,
    payment,
  };
}

export type Earnings = {
  orders: number;
  sales: number;
  costs: number;
  profit: number;
  received: number;
  toCollect: number;
};

/** Adds up a set of orders. Cancelled orders are left out. */
export function summarize(orders: Order[]): Earnings {
  const sum: Earnings = { orders: 0, sales: 0, costs: 0, profit: 0, received: 0, toCollect: 0 };
  for (const o of orders) {
    if (o.status === "cancelled") continue;
    const t = orderTotals(o);
    sum.orders += 1;
    sum.sales += t.total;
    sum.costs += t.costs;
    sum.profit += t.profit;
    sum.received += t.paid;
    sum.toCollect += t.balance;
  }
  return sum;
}

const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo" });

/** Today's date in Sri Lanka, as YYYY-MM-DD. */
export function todayKey() {
  return dayFormat.format(new Date());
}

/** The month `back` months before the one `day` is in, as YYYY-MM. */
export function monthKey(day: string, back = 0) {
  const months = Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7)) - 1 - back;
  return `${Math.floor(months / 12)}-${String((months % 12) + 1).padStart(2, "0")}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12" → "Dec 2026" */
export function monthLabel(month: string, withYear = true) {
  const name = MONTHS[Number(month.slice(5, 7)) - 1] ?? month;
  return withYear ? `${name} ${month.slice(0, 4)}` : name;
}

/** "2026-12-15" → "15 Dec 2026" */
export function dayLabel(day: string) {
  return `${Number(day.slice(8, 10))} ${monthLabel(day)}`;
}

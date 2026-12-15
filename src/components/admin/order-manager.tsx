"use client";

import { useState } from "react";
import { Banknote, Calculator, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import type { Order, OrderStatus } from "@/lib/types";
import { addOrderPayment, deleteOrder, saveOrder } from "@/app/admin/actions";
import { formatLKR } from "@/lib/format";
import {
  ORDER_STATUSES,
  PAYMENT_LABELS,
  PAYMENT_METHODS,
  type PaymentState,
  dayLabel,
  monthKey,
  monthLabel,
  orderTotals,
  summarize,
} from "@/lib/orders";
import { ImageUploader } from "./image-uploader";
import { Card, EarningsTiles } from "./ui";
import { useAdminAction } from "./use-action";

type ProductHint = { name: string; price: number };
type Method = (typeof PAYMENT_METHODS)[number];

const STATUS_STYLE: Record<OrderStatus, string> = {
  pending: "bg-rose text-white",
  in_progress: "bg-amber-100 text-amber-900",
  ready: "bg-sky-100 text-sky-900",
  delivered: "bg-emerald-100 text-emerald-900",
  cancelled: "bg-stone-200 text-stone-700",
};

const PAYMENT_STYLE: Record<PaymentState, string> = {
  unpaid: "bg-red-100 text-red-900",
  advance: "bg-amber-100 text-amber-900",
  paid: "bg-emerald-100 text-emerald-900",
};

function Pill({ className, children }: { className: string; children: React.ReactNode }) {
  return <span className={`rounded-full px-2.5 py-1 text-[0.65rem] tracking-wider whitespace-nowrap uppercase ${className}`}>{children}</span>;
}

/** Typed amount → whole rupees, never negative. */
const num = (s: string) => Math.max(0, Math.round(Number(s) || 0));

export function OrderManager({ orders, products, today }: { orders: Order[]; products: ProductHint[]; today: string }) {
  const [editing, setEditing] = useState<string | null>(null); // an order id, or "new"
  const [period, setPeriod] = useState("month");
  const [pay, setPay] = useState<PaymentState | "all">("all");
  const [search, setSearch] = useState("");

  const thisMonth = monthKey(today);
  const lastMonth = monthKey(today, 1);
  const periods = [
    { value: "month", label: monthLabel(thisMonth), match: (o: Order) => o.date.startsWith(thisMonth) },
    { value: "last", label: monthLabel(lastMonth), match: (o: Order) => o.date.startsWith(lastMonth) },
    { value: "year", label: `All of ${today.slice(0, 4)}`, match: (o: Order) => o.date.startsWith(today.slice(0, 4)) },
    { value: "all", label: "All time", match: () => true },
  ];
  const inPeriod = orders.filter(periods.find((p) => p.value === period)!.match);
  const q = search.trim().toLowerCase();
  const shown = inPeriod.filter(
    (o) =>
      (pay === "all" || (o.status !== "cancelled" && orderTotals(o).payment === pay)) &&
      (!q || `${o.customerName} ${o.ref} ${o.phone} ${o.items.map((i) => i.name).join(" ")}`.toLowerCase().includes(q)),
  );
  const live = inPeriod.filter((o) => o.status !== "cancelled");
  const payTabs = [
    { value: "all" as const, label: "All", n: inPeriod.length },
    ...(["unpaid", "advance", "paid"] as const).map((v) => ({
      value: v,
      label: PAYMENT_LABELS[v],
      n: live.filter((o) => orderTotals(o).payment === v).length,
    })),
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="-mx-4 overflow-x-auto px-4">
          <div className="flex w-max gap-2">
            {periods.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => setPeriod(p.value)}
                className={`rounded-full border px-4 py-2 text-xs whitespace-nowrap transition ${period === p.value ? "bg-bronze border-bronze text-cream" : "border-line text-bronze bg-ivory"}`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
        {editing !== "new" && (
          <button type="button" onClick={() => setEditing("new")} className="btn-primary !py-3">
            <Plus className="size-4" /> Add order
          </button>
        )}
      </div>

      <EarningsTiles sum={summarize(inPeriod)} />

      {editing === "new" && <OrderEditor products={products} today={today} onDone={() => setEditing(null)} />}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="-mx-4 overflow-x-auto px-4">
          <div className="flex w-max gap-2">
            {payTabs.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setPay(t.value)}
                className={`rounded-full border px-4 py-2 text-xs whitespace-nowrap transition ${pay === t.value ? "bg-bronze border-bronze text-cream" : "border-line text-bronze bg-ivory"}`}
              >
                {t.label} <span className="opacity-60">({t.n})</span>
              </button>
            ))}
          </div>
        </div>
        <label className="relative block w-full sm:w-64">
          <Search className="text-muted pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" />
          <input className="field !py-2.5 !pl-10" placeholder="Search customer or item" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search orders" />
        </label>
      </div>

      {shown.length === 0 ? (
        <Card>
          <p className="text-muted py-8 text-center text-sm">
            {orders.length === 0 ? "No orders yet. Press “Add order” to record your first one." : "No orders match this view."}
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {shown.map((o) =>
            editing === o.id ? (
              <OrderEditor key={o.id} order={o} products={products} today={today} onDone={() => setEditing(null)} />
            ) : (
              <OrderCard key={o.id} o={o} today={today} onEdit={() => setEditing(o.id)} />
            ),
          )}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- one order

function OrderCard({ o, today, onEdit }: { o: Order; today: string; onEdit: () => void }) {
  const { pending, run } = useAdminAction();
  const [paying, setPaying] = useState(false);
  const t = orderTotals(o);
  const cancelled = o.status === "cancelled";
  const status = ORDER_STATUSES.find((s) => s.value === o.status)?.label ?? o.status;

  return (
    <Card className={pending ? "opacity-70" : ""}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-bronze text-lg font-medium">{o.customerName}</h2>
            <Pill className={STATUS_STYLE[o.status]}>{status}</Pill>
            {!cancelled && <Pill className={PAYMENT_STYLE[t.payment]}>{PAYMENT_LABELS[t.payment]}</Pill>}
          </div>
          <p className="text-muted text-xs">
            {o.ref} · {dayLabel(o.date)}
            {o.phone && ` · ${o.phone}`}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" onClick={onEdit} className="text-muted hover:text-rose-deep p-2" aria-label="Edit order">
            <Pencil className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => confirm(`Delete the order for ${o.customerName}? This also removes it from your earnings.`) && run(() => deleteOrder(o.id))}
            className="text-muted p-2 hover:text-red-700"
            aria-label="Delete order"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>

      <ul className="text-ink mt-4 space-y-1 text-sm">
        {o.items.map((i, n) => (
          <li key={n} className="flex justify-between gap-4">
            <span className="min-w-0">
              {i.name} <span className="text-muted">× {i.qty}</span>
            </span>
            <span className="shrink-0 tabular-nums">{formatLKR(i.price * i.qty)}</span>
          </li>
        ))}
        {o.deliveryCharge > 0 && (
          <li className="text-muted flex justify-between gap-4"><span>Delivery</span><span className="tabular-nums">{formatLKR(o.deliveryCharge)}</span></li>
        )}
        {o.discount > 0 && (
          <li className="text-muted flex justify-between gap-4"><span>Discount</span><span className="tabular-nums">− {formatLKR(o.discount)}</span></li>
        )}
      </ul>

      <div className="border-line mt-4 grid grid-cols-2 gap-3 border-t pt-4 sm:grid-cols-4">
        <Figure label="Order total" value={formatLKR(t.total)} />
        <Figure label={t.payment === "paid" ? "Fully paid" : t.payment === "advance" ? "Advance paid" : "Paid"} value={formatLKR(t.paid)} tone={t.paid > 0 ? "text-emerald-700 dark:text-emerald-400" : undefined} />
        <Figure label="Balance to collect" value={formatLKR(t.balance)} tone={t.balance > 0 && !cancelled ? "text-rose-deep" : undefined} />
        <Figure label={`Profit · ${t.margin}%`} value={formatLKR(t.profit)} tone={t.profit < 0 ? "text-red-700 dark:text-red-400" : undefined} hint={`Costs ${formatLKR(t.costs)}`} />
      </div>

      {o.payments.length > 0 && (
        <ul className="text-muted mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs">
          {o.payments.map((p) => (
            <li key={p.id}>
              <span className="text-ink tabular-nums">{formatLKR(p.amount)}</span> · {dayLabel(p.date)} · {p.method}
            </li>
          ))}
        </ul>
      )}
      {o.images && o.images.length > 0 && (
        <div className="mt-4">
          <p className="text-muted text-[0.65rem] tracking-wider uppercase">Reference photos</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {o.images.map((src, i) => (
              <a key={src} href={src} target="_blank" rel="noopener noreferrer" className="bg-blush block size-24 overflow-hidden rounded-xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={`Reference photo ${i + 1}`} loading="lazy" className="size-full object-cover transition hover:scale-105" />
              </a>
            ))}
          </div>
        </div>
      )}
      {o.notes && <p className="text-muted mt-3 text-sm whitespace-pre-line">{o.notes}</p>}

      {!cancelled && t.balance > 0 && (
        <div className="mt-4">
          {paying ? (
            <PaymentQuickForm orderId={o.id} balance={t.balance} today={today} onDone={() => setPaying(false)} />
          ) : (
            <button type="button" onClick={() => setPaying(true)} className="btn-outline !py-2.5">
              <Banknote className="size-4" /> Record a payment
            </button>
          )}
        </div>
      )}
    </Card>
  );
}

function Figure({ label, value, tone, hint }: { label: string; value: string; tone?: string; hint?: string }) {
  return (
    <div>
      <p className="text-muted text-[0.65rem] tracking-wider uppercase">{label}</p>
      <p className={`font-display text-xl tabular-nums ${tone ?? "text-bronze"}`}>{value}</p>
      {hint && <p className="text-muted text-xs">{hint}</p>}
    </div>
  );
}

function PaymentQuickForm({ orderId, balance, today, onDone }: { orderId: string; balance: number; today: string; onDone: () => void }) {
  const { pending, run } = useAdminAction();
  const [amount, setAmount] = useState(String(balance));
  const [date, setDate] = useState(today);
  const [method, setMethod] = useState<Method>(PAYMENT_METHODS[0]);
  const left = balance - num(amount);
  return (
    <div className="bg-blush/40 grid gap-3 rounded-2xl p-4 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
      <label className="block">
        <span className="field-label">Amount received (LKR)</span>
        <input className="field" type="number" inputMode="numeric" min={1} max={balance} value={amount} onChange={(e) => setAmount(e.target.value)} />
      </label>
      <label className="block">
        <span className="field-label">Date</span>
        <input className="field" type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} />
      </label>
      <label className="block">
        <span className="field-label">Paid by</span>
        <select className="field" value={method} onChange={(e) => setMethod(e.target.value as Method)}>
          {PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}
        </select>
      </label>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onDone} className="btn-outline !py-2.5">Cancel</button>
        <button
          type="button"
          disabled={pending || num(amount) < 1 || left < 0}
          onClick={() => run(() => addOrderPayment(orderId, { amount: num(amount), date, method }), onDone)}
          className="btn-primary !py-2.5"
        >
          Save
        </button>
      </div>
      <p className="text-muted text-xs sm:col-span-4">
        {left < 0
          ? `That is more than the balance of ${formatLKR(balance)}.`
          : left === 0
            ? "This settles the order — it will show as fully paid."
            : `${formatLKR(left)} will still be left to collect.`}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------- add / edit, with the calculator

type ItemDraft = { key: string; name: string; qty: string; price: string; stone: string; canvas: string; glue: string };

const MATERIALS = [
  { key: "stone", label: "Stone" },
  { key: "canvas", label: "Canvas board" },
  { key: "glue", label: "Glue" },
] as const;
type PaymentDraft = { key: string; id?: string; amount: string; date: string; method: Method };

const newKey = () => Math.random().toString(36).slice(2);
const blankItem = (): ItemDraft => ({ key: newKey(), name: "", qty: "1", price: "", stone: "", canvas: "", glue: "" });
const amountText = (n: number) => (n ? String(n) : "");

function OrderEditor({ order, products, today, onDone }: { order?: Order; products: ProductHint[]; today: string; onDone: () => void }) {
  const { pending, run } = useAdminAction();
  const [customerName, setCustomerName] = useState(order?.customerName ?? "");
  const [phone, setPhone] = useState(order?.phone ?? "");
  const [ref, setRef] = useState(order?.ref ?? "");
  const [date, setDate] = useState(order?.date ?? today);
  const [status, setStatus] = useState<OrderStatus>(order?.status ?? "pending");
  const [items, setItems] = useState<ItemDraft[]>(
    () =>
      order?.items.map((i) => ({
        key: newKey(),
        name: i.name,
        qty: String(i.qty),
        price: amountText(i.price),
        // Orders saved before the breakdown only have one cost figure: it is shown under Stone so nothing is lost.
        // ("beads" is what the stone amount was first saved as.)
        stone: amountText(i.materials ? (i.materials.stone ?? (i.materials as { beads?: number }).beads ?? 0) : i.cost),
        canvas: amountText(i.materials?.canvas ?? 0),
        glue: amountText(i.materials?.glue ?? 0),
      })) ?? [blankItem()],
  );
  const [deliveryCharge, setDeliveryCharge] = useState(amountText(order?.deliveryCharge ?? 0));
  const [deliveryCost, setDeliveryCost] = useState(amountText(order?.deliveryCost ?? 0));
  const [otherCosts, setOtherCosts] = useState(amountText(order?.otherCosts ?? 0));
  const [discount, setDiscount] = useState(amountText(order?.discount ?? 0));
  const [payments, setPayments] = useState<PaymentDraft[]>(
    () => order?.payments.map((p) => ({ key: newKey(), id: p.id, amount: String(p.amount), date: p.date, method: (PAYMENT_METHODS as readonly string[]).includes(p.method) ? (p.method as Method) : "Other" })) ?? [],
  );
  const [images, setImages] = useState<string[]>(order?.images ?? []);
  const [notes, setNotes] = useState(order?.notes ?? "");

  const draft = {
    items: items.map((i) => {
      const stone = num(i.stone), canvas = num(i.canvas), glue = num(i.glue);
      return { name: i.name, qty: Math.max(1, num(i.qty)), price: num(i.price), stone, canvas, glue, cost: stone + canvas + glue };
    }),
    deliveryCharge: num(deliveryCharge),
    deliveryCost: num(deliveryCost),
    otherCosts: num(otherCosts),
    discount: num(discount),
    payments: payments.map((p) => ({ id: p.id ?? "", amount: num(p.amount), date: p.date, method: p.method })),
  };
  const t = orderTotals(draft);
  const overpaid = t.paid > t.total;

  const setItem = (key: string, patch: Partial<ItemDraft>) => setItems((list) => list.map((i) => (i.key === key ? { ...i, ...patch } : i)));
  const setPayment = (key: string, patch: Partial<PaymentDraft>) => setPayments((list) => list.map((p) => (p.key === key ? { ...p, ...patch } : p)));
  const addPayment = (amount: number) => setPayments((list) => [...list, { key: newKey(), amount: amountText(amount), date: today, method: PAYMENT_METHODS[0] }]);

  const save = () =>
    run(
      () =>
        saveOrder({
          id: order?.id,
          ref,
          customerName,
          phone,
          date,
          status,
          images,
          notes,
          ...draft,
          payments: draft.payments.map((p) => ({ ...p, id: p.id || undefined })),
        }),
      onDone,
    );

  return (
    <Card className="!border-rose">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-bronze text-2xl">{order ? `Edit order ${order.ref}` : "New order"}</h2>
        <button type="button" onClick={onDone} className="text-muted p-2" aria-label="Close"><X className="size-5" /></button>
      </div>

      <div className="mt-5 grid gap-8 lg:grid-cols-[1fr_19rem]">
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="field-label">Customer name</span>
              <input className="field" value={customerName} onChange={(e) => setCustomerName(e.target.value)} maxLength={120} />
            </label>
            <label className="block">
              <span className="field-label">Phone (optional)</span>
              <input className="field" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={30} />
            </label>
            <label className="block">
              <span className="field-label">Order date</span>
              <input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
            <label className="block">
              <span className="field-label">Order status</span>
              <select className="field" value={status} onChange={(e) => setStatus(e.target.value as OrderStatus)}>
                {ORDER_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </label>
            <label className="block sm:col-span-2">
              <span className="field-label">Order reference (optional)</span>
              <input className="field" value={ref} onChange={(e) => setRef(e.target.value)} maxLength={24} placeholder="e.g. the SG- code from the WhatsApp message — left blank, one is made for you" />
            </label>
          </div>

          <section>
            <h3 className="eyebrow !text-[0.65rem]">Items</h3>
            <datalist id="order-products">{products.map((p) => <option key={p.name} value={p.name} />)}</datalist>
            <div className="mt-3 space-y-3">
              {items.map((i) => (
                <div key={i.key} className="border-line space-y-3 rounded-2xl border p-3">
                  <div className="grid grid-cols-[1fr_1fr_auto] items-end gap-2 sm:grid-cols-[1fr_4.5rem_7.5rem_auto]">
                    <label className="col-span-3 block sm:col-span-1">
                      <span className="field-label">Item</span>
                      <input
                        className="field"
                        list="order-products"
                        value={i.name}
                        maxLength={160}
                        placeholder="Product or custom piece"
                        onChange={(e) => {
                          const match = products.find((p) => p.name === e.target.value);
                          setItem(i.key, { name: e.target.value, ...(match && !i.price ? { price: String(match.price) } : {}) });
                        }}
                      />
                    </label>
                    <label className="block">
                      <span className="field-label">Qty</span>
                      <input className="field" type="number" inputMode="numeric" min={1} value={i.qty} onChange={(e) => setItem(i.key, { qty: e.target.value })} />
                    </label>
                    <label className="block">
                      <span className="field-label">Price each</span>
                      <input className="field" type="number" inputMode="numeric" min={0} placeholder="0" value={i.price} onChange={(e) => setItem(i.key, { price: e.target.value })} />
                    </label>
                    <button type="button" disabled={items.length === 1} onClick={() => setItems((list) => list.filter((x) => x.key !== i.key))} className="text-muted p-3 hover:text-red-700 disabled:opacity-20" aria-label="Remove item">
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                  <div className="bg-blush/40 rounded-2xl p-3">
                  <p className="text-bronze text-sm font-medium">Cost each</p>
                  <p className="text-muted text-xs">What the materials for one piece cost you.</p>
                  <div className="mt-3 grid grid-cols-3 items-end gap-2 sm:grid-cols-[1fr_1fr_1fr_9rem]">
                    {MATERIALS.map((m) => (
                      <label key={m.key} className="block">
                        <span className="field-label">{m.label}</span>
                        <input className="field" type="number" inputMode="numeric" min={0} placeholder="0" value={i[m.key]} onChange={(e) => setItem(i.key, { [m.key]: e.target.value })} />
                      </label>
                    ))}
                    <div className="col-span-3 flex items-baseline justify-between gap-2 px-1 py-2.5 sm:col-span-1 sm:block sm:text-right">
                      <p className="text-muted text-[0.65rem] tracking-wider uppercase">Total cost each</p>
                      <p className="text-bronze font-medium tabular-nums">{formatLKR(num(i.stone) + num(i.canvas) + num(i.glue))}</p>
                    </div>
                  </div>
                  </div>
                </div>
              ))}
            </div>
            <button type="button" onClick={() => setItems((list) => [...list, blankItem()])} className="text-rose-deep mt-3 inline-flex items-center gap-1.5 text-sm hover:underline">
              <Plus className="size-4" /> Add another item
            </button>
          </section>

          <section>
            <h3 className="eyebrow !text-[0.65rem]">Delivery, discount and other costs</h3>
            <div className="mt-3 grid grid-cols-2 items-end gap-3 sm:grid-cols-4">
              <label className="block">
                <span className="field-label">Delivery fee charged</span>
                <input className="field" type="number" inputMode="numeric" min={0} placeholder="0" value={deliveryCharge} onChange={(e) => setDeliveryCharge(e.target.value)} />
              </label>
              <label className="block">
                <span className="field-label">Courier cost to you</span>
                <input className="field" type="number" inputMode="numeric" min={0} placeholder="0" value={deliveryCost} onChange={(e) => setDeliveryCost(e.target.value)} />
              </label>
              <label className="block">
                <span className="field-label">Packaging / other costs</span>
                <input className="field" type="number" inputMode="numeric" min={0} placeholder="0" value={otherCosts} onChange={(e) => setOtherCosts(e.target.value)} />
              </label>
              <label className="block">
                <span className="field-label">Discount given</span>
                <input className="field" type="number" inputMode="numeric" min={0} placeholder="0" value={discount} onChange={(e) => setDiscount(e.target.value)} />
              </label>
            </div>
          </section>

          <section>
            <h3 className="eyebrow !text-[0.65rem]">Payments received</h3>
            {payments.length === 0 && <p className="text-muted mt-3 text-sm">Nothing recorded yet — this order shows as not paid.</p>}
            <div className="mt-3 space-y-3">
              {payments.map((p) => (
                <div key={p.key} className="grid grid-cols-[1fr_1fr_auto] gap-2 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
                  <label className="block">
                    <span className="field-label">Amount</span>
                    <input className="field" type="number" inputMode="numeric" min={1} value={p.amount} onChange={(e) => setPayment(p.key, { amount: e.target.value })} />
                  </label>
                  <label className="block">
                    <span className="field-label">Date</span>
                    <input className="field" type="date" value={p.date} onChange={(e) => setPayment(p.key, { date: e.target.value })} />
                  </label>
                  <label className="col-span-2 row-start-2 block sm:col-span-1 sm:row-start-auto">
                    <span className="field-label">Paid by</span>
                    <select className="field" value={p.method} onChange={(e) => setPayment(p.key, { method: e.target.value as Method })}>
                      {PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}
                    </select>
                  </label>
                  <button type="button" onClick={() => setPayments((list) => list.filter((x) => x.key !== p.key))} className="text-muted self-end p-3 hover:text-red-700" aria-label="Remove payment">
                    <Trash2 className="size-4" />
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
              <button type="button" onClick={() => addPayment(0)} className="text-rose-deep inline-flex items-center gap-1.5 text-sm hover:underline">
                <Plus className="size-4" /> {payments.length ? "Add another payment" : "Add an advance"}
              </button>
              {t.balance > 0 && (
                <button type="button" onClick={() => addPayment(t.balance)} className="text-rose-deep inline-flex items-center gap-1.5 text-sm hover:underline">
                  <Banknote className="size-4" /> {payments.length ? `Balance paid (${formatLKR(t.balance)})` : `Paid in full (${formatLKR(t.balance)})`}
                </button>
              )}
            </div>
          </section>

          <ImageUploader
            value={images}
            onChange={setImages}
            folder="orders"
            label="Reference photos from the customer"
            hint="Screenshots or photos the customer sent to show what they want. Up to 8 — only you can see them."
            mainBadge={false}
          />

          <label className="block">
            <span className="field-label">Private notes</span>
            <textarea className="field min-h-20" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={2000} placeholder="Design details, delivery address, deadline…" />
          </label>
        </div>

        <aside className="bg-blush/40 h-max rounded-2xl p-5 lg:sticky lg:top-6">
          <h3 className="text-bronze flex items-center gap-2 font-medium"><Calculator className="size-4" /> Calculator</h3>
          <dl className="mt-4 space-y-2 text-sm">
            <Row label="Items" value={formatLKR(t.itemsTotal)} />
            <Row label="Delivery fee" value={`+ ${formatLKR(draft.deliveryCharge)}`} />
            <Row label="Discount" value={`− ${formatLKR(draft.discount)}`} />
            <Row label="Customer pays" value={formatLKR(t.total)} strong />
            <div className="border-line !my-3 border-t" />
            <Row label="Materials" value={formatLKR(t.materialCost)} strong />
            <div className="border-line space-y-2 border-l pl-3">
              {MATERIALS.map((m) => (
                <Row key={m.key} label={m.label} value={formatLKR(draft.items.reduce((s, i) => s + i[m.key] * i.qty, 0))} />
              ))}
            </div>
            <Row label="Courier" value={formatLKR(draft.deliveryCost)} />
            <Row label="Packaging / other" value={formatLKR(draft.otherCosts)} />
            <Row label="Your costs" value={formatLKR(t.costs)} strong />
            <div className="border-line !my-3 border-t" />
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-bronze font-medium">Profit</dt>
              <dd className={`font-display text-2xl tabular-nums ${t.profit < 0 ? "text-red-700 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400"}`}>{formatLKR(t.profit)}</dd>
            </div>
            <Row label="Margin" value={`${t.margin}%`} />
            <div className="border-line !my-3 border-t" />
            <Row label="Paid so far" value={formatLKR(t.paid)} />
            <Row label="Balance to collect" value={formatLKR(t.balance)} strong />
          </dl>
          <p className="mt-3"><Pill className={PAYMENT_STYLE[t.payment]}>{PAYMENT_LABELS[t.payment]}</Pill></p>
          {overpaid && <p className="mt-3 text-xs text-red-700 dark:text-red-400">Payments add up to {formatLKR(t.paid - t.total)} more than the order total — check the amounts.</p>}
        </aside>
      </div>

      <div className="border-line mt-6 flex justify-end gap-2 border-t pt-5">
        <button type="button" onClick={onDone} className="btn-outline !py-2.5">Cancel</button>
        <button type="button" disabled={pending || overpaid} onClick={save} className="btn-primary !py-2.5">
          {pending ? "Saving…" : order ? "Save changes" : "Save order"}
        </button>
      </div>
    </Card>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-3 ${strong ? "text-bronze font-medium" : "text-muted"}`}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

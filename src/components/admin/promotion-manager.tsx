"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import type { Order, PromoPlatform, Promotion } from "@/lib/types";
import { deletePromotion, savePromotion } from "@/app/admin/actions";
import { formatLKR } from "@/lib/format";
import { dayLabel, monthKey, monthLabel, summarize } from "@/lib/orders";
import { PROMO_PLATFORMS, platformLabel, promoTotal, spendByPlatform } from "@/lib/promotions";
import { Card } from "./ui";
import { useAdminAction } from "./use-action";

const PLATFORM_STYLE: Record<PromoPlatform, string> = {
  facebook: "bg-blue-100 text-blue-900",
  instagram: "bg-pink-100 text-pink-900",
  whatsapp: "bg-emerald-100 text-emerald-900",
  tiktok: "bg-stone-800 text-white",
  other: "bg-stone-200 text-stone-700",
};

/** Typed amount → whole rupees, never negative. */
const num = (s: string) => Math.max(0, Math.round(Number(s) || 0));

export function PromotionManager({ promotions, orders, today }: { promotions: Promotion[]; orders: Order[]; today: string }) {
  const [editing, setEditing] = useState<string | null>(null); // an entry id, or "new"
  const [period, setPeriod] = useState("month");
  const [platform, setPlatform] = useState<PromoPlatform | "all">("all");

  const thisMonth = monthKey(today);
  const lastMonth = monthKey(today, 1);
  const periods = [
    { value: "month", label: monthLabel(thisMonth), match: (date: string) => date.startsWith(thisMonth) },
    { value: "last", label: monthLabel(lastMonth), match: (date: string) => date.startsWith(lastMonth) },
    { value: "year", label: `All of ${today.slice(0, 4)}`, match: (date: string) => date.startsWith(today.slice(0, 4)) },
    { value: "all", label: "All time", match: () => true },
  ];
  const current = periods.find((p) => p.value === period)!;
  const inPeriod = promotions.filter((p) => current.match(p.date));
  const shown = inPeriod.filter((p) => platform === "all" || p.platform === platform);
  const spent = promoTotal(inPeriod);
  const byPlatform = spendByPlatform(inPeriod);
  const profit = summarize(orders.filter((o) => current.match(o.date))).profit;
  const tabs = [
    { value: "all" as const, label: "All", n: inPeriod.length },
    ...PROMO_PLATFORMS.map((p) => ({ value: p.value, label: p.label, n: inPeriod.filter((x) => x.platform === p.value).length })),
  ];
  const tab = (active: boolean) =>
    `rounded-full border px-4 py-2 text-xs whitespace-nowrap transition ${active ? "bg-bronze border-bronze text-cream" : "border-line text-bronze bg-ivory"}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="-mx-4 overflow-x-auto px-4">
          <div className="flex w-max gap-2">
            {periods.map((p) => (
              <button key={p.value} type="button" onClick={() => setPeriod(p.value)} className={tab(period === p.value)}>
                {p.label}
              </button>
            ))}
          </div>
        </div>
        {editing !== "new" && (
          <button type="button" onClick={() => setEditing("new")} className="btn-primary !py-3">
            <Plus className="size-4" /> Add spend
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="bg-bronze text-cream col-span-2 rounded-2xl p-4 sm:col-span-3 lg:col-span-1">
          <p className="text-xs tracking-wider uppercase opacity-70">Total spent</p>
          <p className="font-display mt-1 text-2xl tabular-nums">{formatLKR(spent)}</p>
          <p className="mt-1 text-xs opacity-70">{inPeriod.length} entr{inPeriod.length === 1 ? "y" : "ies"}</p>
        </div>
        {PROMO_PLATFORMS.map((p) => (
          <div key={p.value} className="bg-blush/40 rounded-2xl p-4">
            <p className="text-muted text-xs tracking-wider uppercase">{p.label}</p>
            <p className="font-display text-bronze mt-1 text-2xl tabular-nums">{formatLKR(byPlatform[p.value])}</p>
            <p className="text-muted mt-1 text-xs">{spent > 0 ? `${Math.round((byPlatform[p.value] / spent) * 100)}% of spend` : "Nothing yet"}</p>
          </div>
        ))}
      </div>

      {spent > 0 && (
        <p className="text-muted text-sm">
          Orders in this period made {formatLKR(profit)} profit. After promotions that leaves{" "}
          <span className={`font-medium tabular-nums ${profit - spent < 0 ? "text-red-700 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400"}`}>{formatLKR(profit - spent)}</span>.
        </p>
      )}

      {editing === "new" && <PromotionEditor today={today} onDone={() => setEditing(null)} />}

      <div className="-mx-4 overflow-x-auto px-4 pt-2">
        <div className="flex w-max gap-2">
          {tabs.map((t) => (
            <button key={t.value} type="button" onClick={() => setPlatform(t.value)} className={tab(platform === t.value)}>
              {t.label} <span className="opacity-60">({t.n})</span>
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <Card>
          <p className="text-muted py-8 text-center text-sm">
            {promotions.length === 0 ? "Nothing recorded yet. Press “Add spend” to record your first promotion." : "No promotion spend in this view."}
          </p>
        </Card>
      ) : (
        <Card className="!p-0">
          <ul className="divide-line divide-y">
            {shown.map((p) =>
              editing === p.id ? (
                <li key={p.id} className="p-3">
                  <PromotionEditor promotion={p} today={today} onDone={() => setEditing(null)} />
                </li>
              ) : (
                <PromotionRow key={p.id} p={p} onEdit={() => setEditing(p.id)} />
              ),
            )}
          </ul>
        </Card>
      )}
    </div>
  );
}

function PromotionRow({ p, onEdit }: { p: Promotion; onEdit: () => void }) {
  const { pending, run } = useAdminAction();
  return (
    <li className={`flex items-center gap-3 px-5 py-4 sm:px-6 ${pending ? "opacity-60" : ""}`}>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-2.5 py-1 text-[0.65rem] tracking-wider whitespace-nowrap uppercase ${PLATFORM_STYLE[p.platform]}`}>{platformLabel(p.platform)}</span>
          <span className="text-muted text-xs">{dayLabel(p.date)}</span>
        </div>
        {p.note && <p className="text-ink mt-1.5 text-sm break-words">{p.note}</p>}
      </div>
      <p className="font-display text-bronze shrink-0 text-xl tabular-nums">{formatLKR(p.amount)}</p>
      <div className="flex shrink-0 items-center">
        <button type="button" onClick={onEdit} className="text-muted hover:text-rose-deep p-2" aria-label="Edit entry">
          <Pencil className="size-4" />
        </button>
        <button
          type="button"
          onClick={() => confirm(`Delete this ${platformLabel(p.platform)} spend of ${formatLKR(p.amount)}?`) && run(() => deletePromotion(p.id))}
          className="text-muted p-2 hover:text-red-700"
          aria-label="Delete entry"
        >
          <Trash2 className="size-4" />
        </button>
      </div>
    </li>
  );
}

function PromotionEditor({ promotion, today, onDone }: { promotion?: Promotion; today: string; onDone: () => void }) {
  const { pending, run } = useAdminAction();
  const [platform, setPlatform] = useState<PromoPlatform>(promotion?.platform ?? "facebook");
  const [amount, setAmount] = useState(promotion ? String(promotion.amount) : "");
  const [date, setDate] = useState(promotion?.date ?? today);
  const [note, setNote] = useState(promotion?.note ?? "");

  return (
    <Card className="!border-rose">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-bronze text-2xl">{promotion ? "Edit promotion spend" : "New promotion spend"}</h2>
        <button type="button" onClick={onDone} className="text-muted p-2" aria-label="Close"><X className="size-5" /></button>
      </div>

      <div className="mt-5">
        <span className="field-label">Where did you promote?</span>
        <div className="mt-1 flex flex-wrap gap-2">
          {PROMO_PLATFORMS.map((p) => (
            <button
              key={p.value}
              type="button"
              aria-pressed={platform === p.value}
              onClick={() => setPlatform(p.value)}
              className={`rounded-full border px-4 py-2 text-sm transition ${platform === p.value ? "bg-bronze border-bronze text-cream" : "border-line text-bronze bg-ivory"}`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="field-label">Amount spent (LKR)</span>
          <input className="field" type="number" inputMode="numeric" min={1} placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </label>
        <label className="block">
          <span className="field-label">Date</span>
          <input className="field" type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="block sm:col-span-2">
          <span className="field-label">What was it for? (optional)</span>
          <input className="field" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="e.g. Boosted the new tumbler reel for 5 days" />
        </label>
      </div>

      <div className="border-line mt-6 flex justify-end gap-2 border-t pt-5">
        <button type="button" onClick={onDone} className="btn-outline !py-2.5">Cancel</button>
        <button
          type="button"
          disabled={pending || num(amount) < 1}
          onClick={() => run(() => savePromotion({ id: promotion?.id, platform, amount: num(amount), date, note }), onDone)}
          className="btn-primary !py-2.5"
        >
          {pending ? "Saving…" : promotion ? "Save changes" : "Save"}
        </button>
      </div>
    </Card>
  );
}

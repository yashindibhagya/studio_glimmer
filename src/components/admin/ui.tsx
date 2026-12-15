import Link from "next/link";
import { formatLKR } from "@/lib/format";
import type { Earnings } from "@/lib/orders";

export function PageHeader({
  title,
  description,
  action,
  back,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {back && (
          <Link href={back.href} className="text-muted mb-2 inline-block text-sm hover:text-rose-deep">
            ← {back.label}
          </Link>
        )}
        <h1 className="font-display text-bronze text-4xl">{title}</h1>
        {description && <p className="text-muted mt-1 text-sm">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`bg-ivory border-line rounded-3xl border p-5 sm:p-6 ${className}`}>{children}</div>;
}

export function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition ${checked ? "bg-rose" : "bg-line"}`}
      >
        <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${checked ? "left-5.5" : "left-0.5"}`} />
      </button>
      <span>
        <span className="text-bronze block text-sm">{label}</span>
        {hint && <span className="text-muted block text-xs">{hint}</span>}
      </span>
    </label>
  );
}

export function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    new: "bg-rose text-white",
    in_progress: "bg-amber-100 text-amber-900",
    quoted: "bg-sky-100 text-sky-900",
    completed: "bg-emerald-100 text-emerald-900",
    archived: "bg-stone-200 text-stone-700",
  };
  return (
    <span className={`rounded-full px-2.5 py-1 text-[0.65rem] tracking-wider uppercase ${map[status] ?? "bg-line"}`}>
      {status.replace("_", " ")}
    </span>
  );
}

export const STATUS_OPTIONS = [
  { value: "new", label: "New" },
  { value: "in_progress", label: "In progress" },
  { value: "quoted", label: "Quoted" },
  { value: "completed", label: "Completed" },
  { value: "archived", label: "Archived" },
] as const;

/** The four headline money figures for a set of orders. */
export function EarningsTiles({ sum }: { sum: Earnings }) {
  const margin = sum.sales > 0 ? Math.round((sum.profit / sum.sales) * 100) : 0;
  const tiles = [
    { label: "Sales", value: sum.sales, hint: `${sum.orders} order${sum.orders === 1 ? "" : "s"}` },
    { label: "Profit", value: sum.profit, hint: `${margin}% of sales · costs ${formatLKR(sum.costs)}`, tone: sum.profit < 0 ? "text-red-700 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400" },
    { label: "Money received", value: sum.received, hint: "Advances and full payments" },
    { label: "Still to collect", value: sum.toCollect, hint: "Balances customers owe", tone: sum.toCollect > 0 ? "text-rose-deep" : undefined },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {tiles.map((t) => (
        <div key={t.label} className="bg-blush/40 rounded-2xl p-4">
          <p className="text-muted text-xs tracking-wider uppercase">{t.label}</p>
          <p className={`font-display mt-1 text-2xl tabular-nums sm:text-3xl ${t.tone ?? "text-bronze"}`}>{formatLKR(t.value)}</p>
          <p className="text-muted mt-1 text-xs">{t.hint}</p>
        </div>
      ))}
    </div>
  );
}

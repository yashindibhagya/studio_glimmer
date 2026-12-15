"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, Loader2, Plus, Trash2, X } from "lucide-react";
import type { Product, ProductOption } from "@/lib/types";
import { saveProduct, type ProductInput } from "@/app/admin/actions";
import { ImageUploader } from "./image-uploader";
import { VideoUploader } from "./video-uploader";
import { Card, Toggle } from "./ui";

/** An option as the form edits it: prices are typed text until saved. */
type FormOption = { name: string; values: string[]; prices?: Record<string, string> };

const toFormOption = (o: ProductOption): FormOption => ({
  name: o.name,
  values: o.values,
  ...(o.prices ? { prices: Object.fromEntries(Object.entries(o.prices).map(([k, v]) => [k, String(v)])) } : {}),
});

export function ProductForm({ product, categories }: { product?: Product; categories: { id: string; name: string }[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const [f, setF] = useState({
    name: product?.name ?? "",
    categoryId: product?.categoryId ?? categories[0]?.id ?? "",
    price: product ? String(product.price) : "",
    compareAtPrice: product?.compareAtPrice ? String(product.compareAtPrice) : "",
    description: product?.description ?? "",
    images: product?.images ?? [],
    videos: product?.videos ?? [],
    options: (product?.options ?? []).map(toFormOption),
    personalizable: product?.personalizable ?? false,
    personalizationLabel: product?.personalizationLabel ?? "",
    featured: product?.featured ?? false,
    isNew: product?.isNew ?? true,
    inStock: product?.inStock ?? true,
    visible: product?.visible ?? true,
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => {
    setSaved(false);
    setF((s) => ({ ...s, [k]: v }));
  };

  const setOption = (i: number, patch: Partial<FormOption>) =>
    set("options", f.options.map((x, k) => (k === i ? { ...x, ...patch } : x)));

  // The option whose choices set the price (at most one).
  const pricedIndex = f.options.findIndex((o) => o.prices);
  const priced = pricedIndex >= 0 ? f.options[pricedIndex] : undefined;
  const pricedNumbers = priced ? priced.values.map((v) => priced.prices?.[v]).filter((p): p is string => !!p).map(Number) : [];
  const lowest = pricedNumbers.length ? Math.min(...pricedNumbers) : null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const options = f.options
      .map((o) => {
        const values = o.values.map((v) => v.trim()).filter(Boolean);
        if (!o.prices) return { name: o.name.trim(), values };
        return { name: o.name.trim(), values, prices: Object.fromEntries(values.map((v) => [v, Number(o.prices![v] ?? "")])) };
      })
      .filter((o) => o.name && o.values.length);
    const missing = f.options.find((o) => o.prices && o.values.some((v) => !o.prices![v]));
    if (missing) {
      setError(`Add a price for every choice of “${missing.name || "the option"}”.`);
      return;
    }
    const input: ProductInput = {
      ...f,
      id: product?.id,
      price: priced && lowest !== null ? String(lowest) : f.price,
      compareAtPrice: f.compareAtPrice ? f.compareAtPrice : null,
      options,
    };
    start(async () => {
      const res = await saveProduct(input);
      if (!res.ok) {
        setError(res.error ?? "Could not save");
        return;
      }
      setSaved(true);
      if (!product) router.replace(`/admin/products/${res.id}`);
      else router.refresh();
    });
  };

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-6">
        <Card className="space-y-5">
          <label className="block">
            <span className="field-label">Product name *</span>
            <input className="field" value={f.name} onChange={(e) => set("name", e.target.value)} required maxLength={120} />
          </label>
          <label className="block">
            <span className="field-label">Description</span>
            <textarea className="field min-h-32" value={f.description} onChange={(e) => set("description", e.target.value)} maxLength={4000} />
          </label>
        </Card>

        <Card>
          <ImageUploader value={f.images} onChange={(v) => set("images", v)} folder="products" />
        </Card>

        <Card>
          <VideoUploader value={f.videos} onChange={(v) => set("videos", v)} />
        </Card>

        <Card className="space-y-5">
          <div>
            <h2 className="text-bronze font-medium">Options</h2>
            <p className="text-muted text-xs">Let customers choose things like colour, size or phone model. Their choice is included in the WhatsApp order. Turn on “Price changes” to give each choice its own price, e.g. Canvas size: 6×6 in = 100, 6×10 in = 130.</p>
          </div>
          {f.options.map((o, i) => (
            <div key={i} className="border-line space-y-3 rounded-2xl border p-4">
              <div className="flex items-center gap-2">
                <input
                  className="field"
                  placeholder="Option name, e.g. Colour"
                  value={o.name}
                  onChange={(e) => setOption(i, { name: e.target.value })}
                />
                <button type="button" onClick={() => set("options", f.options.filter((_, k) => k !== i))} className="text-muted hover:text-red-700 p-2" aria-label="Remove option">
                  <Trash2 className="size-4" />
                </button>
              </div>
              <Toggle
                checked={!!o.prices}
                onChange={(on) =>
                  // Only one option can set the price: turning it on here turns it off elsewhere.
                  set(
                    "options",
                    f.options.map((x, k) =>
                      k === i
                        ? on
                          ? { ...x, prices: Object.fromEntries(x.values.map((v) => [v, x.prices?.[v] ?? f.price])) }
                          : { name: x.name, values: x.values }
                        : on && x.prices
                          ? { name: x.name, values: x.values }
                          : x,
                    ),
                  )
                }
                label="Price changes with this choice"
                hint={o.prices ? "Set a price for each choice below." : pricedIndex >= 0 && pricedIndex !== i ? "Turning this on moves pricing from the other option." : undefined}
              />
              <ValuesEditor
                values={o.values}
                prices={o.prices}
                onChange={(values, prices) => setOption(i, prices ? { values, prices } : { values })}
              />
            </div>
          ))}
          {f.options.length < 5 && (
            <button type="button" onClick={() => set("options", [...f.options, { name: "", values: [] }])} className="btn-outline !py-2.5">
              <Plus className="size-4" /> Add option
            </button>
          )}
          <div className="border-line border-t pt-5">
            <Toggle
              checked={f.personalizable}
              onChange={(v) => set("personalizable", v)}
              label="Allow personalisation"
              hint="Shows a text box so customers can add a name, initials or message."
            />
            {f.personalizable && (
              <label className="mt-3 block">
                <span className="field-label">Personalisation box label</span>
                <input className="field" placeholder="e.g. Name to add" value={f.personalizationLabel} onChange={(e) => set("personalizationLabel", e.target.value)} maxLength={60} />
              </label>
            )}
          </div>
        </Card>
      </div>

      <div className="space-y-6 lg:sticky lg:top-6 lg:self-start">
        <Card className="space-y-5">
          <label className="block">
            <span className="field-label">Category *</span>
            <select className="field" value={f.categoryId} onChange={(e) => set("categoryId", e.target.value)} required>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          {priced ? (
            <div>
              <span className="field-label">Price (LKR)</span>
              <p className="border-line bg-blush/40 text-bronze rounded-xl border px-4 py-3 text-sm">
                Set by <strong>{priced.name || "the option"}</strong>
                {lowest !== null && <> — from LKR {lowest.toLocaleString("en-LK")}</>}
              </p>
            </div>
          ) : (
            <label className="block">
              <span className="field-label">Price (LKR) *</span>
              <input className="field" inputMode="numeric" value={f.price} onChange={(e) => set("price", e.target.value.replace(/\D/g, ""))} required placeholder="4500" />
            </label>
          )}
          <label className="block">
            <span className="field-label">Original price (optional)</span>
            <input className="field" inputMode="numeric" value={f.compareAtPrice} onChange={(e) => set("compareAtPrice", e.target.value.replace(/\D/g, ""))} placeholder="Shows a Sale badge" />
          </label>
        </Card>
        <Card className="space-y-4">
          <Toggle checked={f.visible} onChange={(v) => set("visible", v)} label="Visible on website" />
          <Toggle checked={f.featured} onChange={(v) => set("featured", v)} label="Featured" hint="Shown in “Most Loved” on the homepage" />
          <Toggle checked={f.isNew} onChange={(v) => set("isNew", v)} label="New in" hint="Shows a “New in” badge" />
          <Toggle checked={f.inStock} onChange={(v) => set("inStock", v)} label="Ready to ship" hint="Turn off to show “Made to order”" />
        </Card>
        {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
        <div className="flex gap-3">
          <button type="submit" className="btn-primary flex-1" disabled={pending}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : saved ? <><Check className="size-4" /> Saved</> : product ? "Save changes" : "Create product"}
          </button>
          {product && (
            <Link href={`/product/${product.slug}`} target="_blank" className="btn-outline !px-4">View</Link>
          )}
        </div>
      </div>
    </form>
  );
}

function ValuesEditor({
  values,
  prices,
  onChange,
}: {
  values: string[];
  prices?: Record<string, string>;
  onChange: (values: string[], prices?: Record<string, string>) => void;
}) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const parts = draft.split(",").map((s) => s.trim()).filter((s) => s && !values.includes(s));
    if (parts.length) onChange([...values, ...parts], prices && { ...prices, ...Object.fromEntries(parts.map((p) => [p, ""])) });
    setDraft("");
  };
  const remove = (v: string) => {
    if (!prices) return onChange(values.filter((x) => x !== v));
    const rest = { ...prices };
    delete rest[v];
    onChange(values.filter((x) => x !== v), rest);
  };
  return (
    <div>
      {prices ? (
        <ul className="space-y-2">
          {values.map((v) => (
            <li key={v} className="flex items-center gap-2">
              <span className="bg-blush text-bronze min-w-0 flex-1 truncate rounded-full px-3 py-2 text-sm">{v}</span>
              <label className="flex items-center gap-1.5">
                <span className="text-muted text-xs">LKR</span>
                <input
                  className={`field !w-28 !py-2 !text-sm ${prices[v] ? "" : "!border-red-300"}`}
                  inputMode="numeric"
                  placeholder="Price"
                  aria-label={`Price for ${v}`}
                  value={prices[v] ?? ""}
                  onChange={(e) => onChange(values, { ...prices, [v]: e.target.value.replace(/\D/g, "") })}
                />
              </label>
              <button type="button" onClick={() => remove(v)} className="text-muted hover:text-red-700 p-1.5" aria-label={`Remove ${v}`}>
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-wrap gap-2">
          {values.map((v) => (
            <span key={v} className="bg-blush text-bronze flex items-center gap-1 rounded-full py-1 pr-1.5 pl-3 text-sm">
              {v}
              <button type="button" onClick={() => remove(v)} className="hover:text-red-700 p-0.5" aria-label={`Remove ${v}`}>
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="mt-2 flex gap-2">
        <input
          className="field !py-2 !text-sm"
          placeholder={prices ? "Add a choice, e.g. 6×6 in (press Enter)" : "Add a choice, e.g. Rose gold (press Enter)"}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
          onBlur={add}
        />
      </div>
    </div>
  );
}

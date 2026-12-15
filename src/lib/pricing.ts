import type { Product, ProductOption } from "./types";

/** The one option whose choices set the price, e.g. Canvas size → 6×6 in = 100, 6×10 in = 130. */
export function priceOption(options: ProductOption[]): ProductOption | undefined {
  return options.find((o) => o.prices && o.values.length && o.values.every((v) => typeof o.prices![v] === "number"));
}

/** What one piece costs with these choices. Falls back to the product's base price. */
export function priceFor(product: Pick<Product, "price" | "options">, choices: Record<string, string>): number {
  const o = priceOption(product.options ?? []);
  const chosen = o ? choices[o.name] : undefined;
  return o && chosen !== undefined && typeof o.prices![chosen] === "number" ? o.prices![chosen] : product.price;
}

/** True when the price depends on what the customer picks, so cards say "From". */
export function hasPriceRange(product: Pick<Product, "options">): boolean {
  const o = priceOption(product.options ?? []);
  return !!o && new Set(o.values.map((v) => o.prices![v])).size > 1;
}

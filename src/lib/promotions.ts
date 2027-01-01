import type { PromoPlatform, Promotion } from "@/lib/types";

export const PROMO_PLATFORMS: { value: PromoPlatform; label: string }[] = [
  { value: "facebook", label: "Facebook" },
  { value: "instagram", label: "Instagram" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "tiktok", label: "TikTok" },
  { value: "other", label: "Other" },
];

export const platformLabel = (p: PromoPlatform) => PROMO_PLATFORMS.find((x) => x.value === p)?.label ?? p;

/** Adds up what was spent in all, in LKR. */
export const promoTotal = (list: Promotion[]) => list.reduce((s, p) => s + p.amount, 0);

/** What was spent on each platform, in LKR. Every platform is present, at 0 when unused. */
export function spendByPlatform(list: Promotion[]): Record<PromoPlatform, number> {
  const sum: Record<PromoPlatform, number> = { facebook: 0, instagram: 0, whatsapp: 0, tiktok: 0, other: 0 };
  for (const p of list) sum[p.platform] = (sum[p.platform] ?? 0) + p.amount;
  return sum;
}

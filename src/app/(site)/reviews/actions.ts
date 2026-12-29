"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { z } from "zod";
import { store } from "@/lib/store";
import { readImage } from "@/lib/images";
import type { Review } from "@/lib/types";

export type ReviewFormState = { ok: boolean; error?: string; fieldErrors?: Record<string, string> };

const MAX_REVIEW_PHOTOS = 3;

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(60),
  rating: z.coerce.number().int().min(1, "Please choose a star rating").max(5, "Please choose a star rating"),
  product: z.string().trim().max(120).optional(),
  productId: z.string().max(60).optional(),
  text: z.string().trim().min(5, "Please write a few words about your order").max(600, "Please keep it under 600 characters"),
});

// Basic per-IP rate limit: 3 reviews per hour per server instance.
const hits = new Map<string, number[]>();
function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60 * 60 * 1000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 3;
}

/**
 * Saves a review from a customer. It stays hidden until the admin approves it,
 * so nothing a visitor writes reaches the public site unchecked.
 */
export async function submitReview(_prev: ReviewFormState, formData: FormData): Promise<ReviewFormState> {
  // Spam trap: a hidden checkbox real people never see or tick.
  if (formData.get("sg_trap")) return { ok: true };

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimited(ip)) {
    return { ok: false, error: "You've sent a few reviews already — thank you! Please try again later." };
  }

  const parsed = schema.safeParse({
    name: formData.get("name") ?? "",
    rating: formData.get("rating") ?? 0,
    product: (formData.get("product") as string) || undefined,
    productId: (formData.get("productId") as string) || undefined,
    text: formData.get("text") ?? "",
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { ok: false, fieldErrors, error: "Please check the highlighted fields." };
  }

  // A review left on a product page: check the product exists and use its real name.
  if (parsed.data.productId) {
    const product = await store.get("products", parsed.data.productId);
    if (!product || !product.visible) return { ok: false, error: "This product is no longer available." };
    parsed.data.product = product.name;
  }

  const files = formData
    .getAll("images")
    .filter((f) => f instanceof Blob && f.size > 0)
    .slice(0, MAX_REVIEW_PHOTOS);
  const images: string[] = [];
  try {
    for (const f of files) {
      const { bytes, type } = await readImage(f);
      images.push(await store.uploadImage(bytes, type, "reviews"));
    }
  } catch (e) {
    await Promise.all(images.map((u) => store.deleteImage(u).catch(() => undefined)));
    return { ok: false, error: e instanceof Error ? e.message : "Could not upload your photo." };
  }

  const all = await store.list("reviews");
  const review: Review = {
    id: randomUUID(),
    ...parsed.data,
    images,
    fromCustomer: true,
    visible: false,
    // Newest first once approved.
    sortOrder: Math.min(1, ...all.map((r) => r.sortOrder)) - 1,
    createdAt: new Date().toISOString(),
  };
  await store.put("reviews", review);
  return { ok: true };
}

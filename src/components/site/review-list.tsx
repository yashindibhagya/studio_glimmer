"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { Review } from "@/lib/types";
import { ReviewCards } from "./review-cards";

const FIRST = 3;

/** Shows the first 3 reviews, with a button that reveals the rest. */
export function ReviewList({ reviews }: { reviews: Review[] }) {
  const [all, setAll] = useState(false);
  const hidden = reviews.length - FIRST;
  return (
    <>
      <ReviewCards reviews={all ? reviews : reviews.slice(0, FIRST)} />
      {!all && hidden > 0 && (
        <div className="mt-10 text-center">
          <button type="button" onClick={() => setAll(true)} className="btn-outline">
            Load more reviews ({hidden}) <ChevronDown className="size-4" />
          </button>
        </div>
      )}
    </>
  );
}

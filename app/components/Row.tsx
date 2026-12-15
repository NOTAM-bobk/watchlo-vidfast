"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { MediaSummary } from "@/lib/types";
import MediaCard, { CardSkeleton } from "./MediaCard";

interface RowProps {
  title: string;
  items?: MediaSummary[];
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
}

export default function Row({ title, items, loading, error, onRetry }: RowProps) {
  const scroller = useRef<HTMLDivElement>(null);

  function scrollBy(dir: 1 | -1) {
    scroller.current?.scrollBy({ left: dir * 620, behavior: "smooth" });
  }

  return (
    <section aria-label={title}>
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className="font-display text-2xl font-semibold tracking-tight">{title}</h2>
        {!loading && !error && items && items.length > 0 ? (
          <div className="hidden gap-1.5 md:flex">
            <button
              onClick={() => scrollBy(-1)}
              aria-label={`Scroll ${title} left`}
              className="flex size-8 items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-saffron/60 hover:text-cream"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              onClick={() => scrollBy(1)}
              aria-label={`Scroll ${title} right`}
              className="flex size-8 items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-saffron/60 hover:text-cream"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        ) : null}
      </div>

      {error ? (
        <div className="flex items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3 text-sm text-muted">
          <span>{error}</span>
          {onRetry ? (
            <button onClick={onRetry} className="text-saffron underline underline-offset-2">
              Try again
            </button>
          ) : null}
        </div>
      ) : (
        <div
          ref={scroller}
          className="no-scrollbar -mx-5 flex snap-x gap-4 overflow-x-auto px-5 pb-1 sm:-mx-8 sm:px-8"
        >
          {loading
            ? Array.from({ length: 8 }).map((_, i) => <CardSkeleton key={i} />)
            : (items ?? []).map((item) => <MediaCard key={`${item.kind}-${item.id}`} item={item} />)}
          {!loading && items && items.length === 0 ? (
            <p className="py-10 text-sm text-muted">Nothing to show here yet.</p>
          ) : null}
        </div>
      )}
    </section>
  );
}

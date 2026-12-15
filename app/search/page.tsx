"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Search as SearchIcon } from "lucide-react";
import { ApiError, openKeyDialog, useApi } from "@/lib/client";
import type { MediaSummary } from "@/lib/types";
import MediaCard, { CardSkeleton } from "@/app/components/MediaCard";

const GRID = "grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6";

function ResultGrid({
  items,
  loading,
  error,
}: {
  items?: MediaSummary[];
  loading: boolean;
  error?: string;
}) {
  if (error) {
    return <p className="rounded-xl border border-line bg-surface px-4 py-3 text-sm text-muted">{error}</p>;
  }
  if (loading) {
    return (
      <div className={GRID}>
        {Array.from({ length: 12 }).map((_, i) => (
          <CardSkeleton key={i} fluid />
        ))}
      </div>
    );
  }
  if (!items || items.length === 0) {
    return <p className="text-sm text-muted">No matches in this catalog.</p>;
  }
  return (
    <div className={GRID}>
      {items.map((item) => (
        <MediaCard key={`${item.kind}-${item.id}`} item={item} fluid />
      ))}
    </div>
  );
}

function SearchInner() {
  const q = (useSearchParams().get("q") ?? "").trim();

  const tmdb = useApi<{ results: MediaSummary[] }>(
    q ? `/api/tmdb?action=search&q=${encodeURIComponent(q)}` : null
  );
  const anime = useApi<{ results: MediaSummary[] }>(
    q ? `/api/anime?action=search&q=${encodeURIComponent(q)}` : null
  );

  const missingKey = tmdb.error instanceof ApiError && tmdb.error.code === "missing_key";

  if (!q) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-24 text-center sm:px-8">
        <SearchIcon className="mx-auto size-8 text-muted" aria-hidden />
        <h1 className="mt-4 font-display text-3xl font-semibold">Search Watchlo</h1>
        <p className="mt-3 text-muted">Type a movie, series or anime name in the search bar above.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-12 px-5 pb-8 pt-10 sm:px-8">
      <div>
        <p className="text-sm text-saffron">Results for</p>
        <h1 className="mt-1 text-balance font-display text-4xl font-semibold tracking-tight">{q}</h1>
      </div>

      <section className="space-y-5">
        <h2 className="font-display text-2xl font-semibold">Movies and series</h2>
        {missingKey ? (
          <div className="flex flex-col gap-3 rounded-xl border border-dashed border-saffron/40 bg-saffron/[0.04] p-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted">
              Add a TMDB key to search movies and series. Anime results are below.
            </p>
            <button
              onClick={openKeyDialog}
              className="h-10 shrink-0 rounded-full bg-saffron px-5 text-sm font-medium text-ink hover:bg-[#ffbe55]"
            >
              Add TMDB key
            </button>
          </div>
        ) : (
          <ResultGrid
            items={tmdb.data?.results}
            loading={tmdb.isLoading}
            error={tmdb.error ? tmdb.error.message : undefined}
          />
        )}
      </section>

      <section className="space-y-5">
        <h2 className="font-display text-2xl font-semibold">Anime</h2>
        <ResultGrid
          items={anime.data?.results}
          loading={anime.isLoading}
          error={anime.error ? anime.error.message : undefined}
        />
      </section>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="min-h-[50vh]" />}>
      <SearchInner />
    </Suspense>
  );
}

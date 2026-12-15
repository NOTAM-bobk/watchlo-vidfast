"use client";

import Link from "next/link";
import { KeyRound, Play, Star, Info } from "lucide-react";
import { ApiError, openKeyDialog, useApi } from "@/lib/client";
import type { MediaSummary } from "@/lib/types";
import Row from "./components/Row";

interface TmdbHome {
  trendingMovies: MediaSummary[];
  topMovies: MediaSummary[];
  trendingTv: MediaSummary[];
  topTv: MediaSummary[];
}

interface AnimeHome {
  trending: MediaSummary[];
  popular: MediaSummary[];
}

const KIND_LABEL: Record<string, string> = { movie: "Film", tv: "Series", anime: "Anime" };

function KeyPrompt({ label }: { label: string }) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-dashed border-saffron/40 bg-saffron/[0.04] p-6 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <KeyRound className="mt-0.5 size-5 shrink-0 text-saffron" aria-hidden />
        <div>
          <p className="font-medium text-cream">{label}</p>
          <p className="mt-1 text-sm text-muted">
            Add a free TMDB API key to load movies and series. Anime already works.
          </p>
        </div>
      </div>
      <button
        onClick={openKeyDialog}
        className="h-10 shrink-0 rounded-full bg-saffron px-5 text-sm font-medium text-ink transition-colors hover:bg-[#ffbe55]"
      >
        Add TMDB key
      </button>
    </div>
  );
}

function errorText(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  return "Could not load this section.";
}

function Hero({ item }: { item: MediaSummary }) {
  const watchHref =
    item.kind === "tv"
      ? `/watch/tv/${item.id}?season=1&episode=1`
      : `/watch/${item.kind}/${item.id}`;

  return (
    <section className="grain relative overflow-hidden">
      <div className="relative h-[64vh] max-h-[700px] min-h-[460px] w-full">
        {item.backdrop ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.backdrop}
            alt=""
            className="absolute inset-0 size-full object-cover object-top opacity-60"
          />
        ) : item.poster ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.poster}
            alt=""
            className="absolute right-0 top-0 h-full w-2/3 object-cover object-top opacity-40 [mask-image:linear-gradient(to_left,black,transparent)]"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/70 to-ink/10" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/55 to-transparent" />

        <div className="relative mx-auto flex h-full max-w-[1400px] flex-col justify-end px-5 pb-14 sm:px-8">
          <p className="flex items-center gap-2 text-sm text-saffron">
            <span className="inline-block size-1.5 rounded-full bg-saffron" aria-hidden />
            Featured {KIND_LABEL[item.kind].toLowerCase()} this week
          </p>
          <h1 className="mt-3 max-w-3xl text-balance font-display text-4xl font-semibold leading-[1.02] tracking-tight sm:text-6xl">
            {item.title}
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-cream/80">
            {item.year ? <span>{item.year}</span> : null}
            {item.rating ? (
              <span className="inline-flex items-center gap-1.5">
                <Star className="size-3.5 fill-saffron text-saffron" aria-hidden />
                {item.rating.toFixed(1)}
              </span>
            ) : null}
            <span>{KIND_LABEL[item.kind]}</span>
          </div>
          {item.overview ? (
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-cream/75 line-clamp-3">
              {item.overview}
            </p>
          ) : null}
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href={watchHref}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-saffron px-6 text-sm font-semibold text-ink transition-colors hover:bg-[#ffbe55]"
            >
              <Play className="size-4 fill-ink" aria-hidden />
              Watch now
            </Link>
            <Link
              href={`/${item.kind}/${item.id}`}
              className="inline-flex h-11 items-center gap-2 rounded-full border border-cream/25 bg-ink/30 px-6 text-sm font-medium text-cream backdrop-blur transition-colors hover:border-cream/60"
            >
              <Info className="size-4" aria-hidden />
              More info
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function HeroSkeleton() {
  return (
    <div className="relative h-[64vh] max-h-[700px] min-h-[460px] w-full">
      <div className="absolute inset-0 animate-pulse bg-surface" />
      <div className="relative mx-auto flex h-full max-w-[1400px] flex-col justify-end gap-4 px-5 pb-14 sm:px-8">
        <div className="h-4 w-40 animate-pulse rounded bg-raised" />
        <div className="h-14 w-2/3 max-w-xl animate-pulse rounded bg-raised" />
        <div className="h-4 w-1/2 max-w-md animate-pulse rounded bg-raised" />
        <div className="mt-2 flex gap-3">
          <div className="h-11 w-36 animate-pulse rounded-full bg-raised" />
          <div className="h-11 w-32 animate-pulse rounded-full bg-raised" />
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const tmdb = useApi<TmdbHome>("/api/tmdb?action=home");
  const anime = useApi<AnimeHome>("/api/anime?action=home");

  const missingKey = tmdb.error instanceof ApiError && tmdb.error.code === "missing_key";
  const tmdbError = tmdb.error && !missingKey ? errorText(tmdb.error) : undefined;

  const hero = tmdb.data?.trendingMovies?.[0] ?? anime.data?.trending?.[0] ?? null;

  return (
    <>
      {hero ? <Hero item={hero} /> : <HeroSkeleton />}

      <div className="mx-auto max-w-[1400px] space-y-16 px-5 pt-6 sm:px-8 sm:pt-10">
        <section id="movies" className="scroll-mt-24 space-y-12">
          <h2 className="font-display text-3xl font-semibold tracking-tight">Movies</h2>
          {missingKey ? (
            <KeyPrompt label="Movies are hidden until a TMDB key is set." />
          ) : (
            <>
              <Row
                title="Trending movies"
                items={tmdb.data?.trendingMovies}
                loading={tmdb.isLoading}
                error={tmdbError}
                onRetry={() => tmdb.mutate()}
              />
              <Row
                title="Top rated movies"
                items={tmdb.data?.topMovies}
                loading={tmdb.isLoading}
                error={tmdbError}
                onRetry={() => tmdb.mutate()}
              />
            </>
          )}
        </section>

        <section id="series" className="scroll-mt-24 space-y-12">
          <h2 className="font-display text-3xl font-semibold tracking-tight">Series</h2>
          {missingKey ? (
            <KeyPrompt label="Series are hidden until a TMDB key is set." />
          ) : (
            <>
              <Row
                title="Trending series"
                items={tmdb.data?.trendingTv}
                loading={tmdb.isLoading}
                error={tmdbError}
                onRetry={() => tmdb.mutate()}
              />
              <Row
                title="Top rated series"
                items={tmdb.data?.topTv}
                loading={tmdb.isLoading}
                error={tmdbError}
                onRetry={() => tmdb.mutate()}
              />
            </>
          )}
        </section>

        <section id="anime" className="scroll-mt-24 space-y-12">
          <h2 className="font-display text-3xl font-semibold tracking-tight">Anime</h2>
          <Row
            title="Trending now"
            items={anime.data?.trending}
            loading={anime.isLoading}
            error={anime.error ? errorText(anime.error) : undefined}
            onRetry={() => anime.mutate()}
          />
          <Row
            title="Most popular"
            items={anime.data?.popular}
            loading={anime.isLoading}
            error={anime.error ? errorText(anime.error) : undefined}
            onRetry={() => anime.mutate()}
          />
        </section>
      </div>
    </>
  );
}

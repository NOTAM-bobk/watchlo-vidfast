"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import Player from "@/app/components/Player";
import { ApiError, openKeyDialog, useApi } from "@/lib/client";
import type { AnimeMapping, Episode, Kind, MediaDetail } from "@/lib/types";

const KIND_LABEL: Record<Kind, string> = { movie: "Film", tv: "Series", anime: "Anime" };

function WatchView() {
  const params = useParams<{ kind: string; id: string }>();
  const sp = useSearchParams();
  const router = useRouter();

  const kind: Kind = params.kind === "tv" || params.kind === "anime" ? params.kind : "movie";
  const id = Number(params.id);
  const validId = Number.isFinite(id) && id > 0;

  const season = Math.max(1, Number(sp.get("season")) || 1);
  const episode = Math.max(1, Number(sp.get("episode")) || 1);
  const qTmdb = Number(sp.get("tmdb")) || 0;
  const qMedia: "movie" | "tv" = sp.get("media") === "movie" ? "movie" : "tv";

  const detailUrl =
    kind === "anime"
      ? `/api/anime?action=detail&id=${id}`
      : `/api/tmdb?action=detail&media=${kind}&id=${id}`;
  const detail = useApi<MediaDetail>(validId ? detailUrl : null);

  const episodes = useApi<{ episodes: Episode[] }>(
    validId && kind === "tv" ? `/api/tmdb?action=season&id=${id}&season=${season}` : null
  );

  const missingKey = detail.error instanceof ApiError && detail.error.code === "missing_key";

  const animeMap: AnimeMapping | null =
    kind === "anime"
      ? (detail.data?.tmdb ??
        (qTmdb
          ? { tmdbId: qTmdb, mediaType: qMedia, season: Math.max(1, Number(sp.get("season")) || 1) }
          : null))
      : null;

  let player: { media: "movie" | "tv"; id: number | string; season?: number; episode?: number } | null =
    null;
  if (validId) {
    if (kind === "movie") player = { media: "movie", id };
    else if (kind === "tv") player = { media: "tv", id, season, episode };
    else if (animeMap)
      player = { media: animeMap.mediaType, id: animeMap.tmdbId, season: animeMap.season, episode };
  }

  const title = detail.data?.title ?? `${KIND_LABEL[kind]} #${id}`;
  const eps = episodes.data?.episodes ?? [];
  const currentIndex = eps.findIndex((e) => e.episodeNumber === episode);
  const prevEp = currentIndex > 0 ? eps[currentIndex - 1].episodeNumber : undefined;
  const nextEp =
    currentIndex >= 0 && currentIndex < eps.length - 1 ? eps[currentIndex + 1].episodeNumber : undefined;

  const animeEpisodeCount = Math.min(detail.data?.numberOfEpisodes || 1, 300);
  const animeEpisodes = Array.from({ length: animeEpisodeCount }, (_, i) => i + 1);

  return (
    <div className="mx-auto max-w-[1360px] px-4 pb-6 pt-5 sm:px-8">
      <div className="mb-4 flex items-center justify-between gap-3">
        <Link
          href={validId ? `/${kind}/${id}` : "/"}
          className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-cream"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Back to details
        </Link>
        <p className="truncate text-sm text-muted">
          {KIND_LABEL[kind]}
          {kind === "tv" ? ` · S${String(season).padStart(2, "0")}E${String(episode).padStart(2, "0")}` : ""}
          {kind === "anime" && player ? ` · Episode ${episode}` : ""}
        </p>
      </div>

      <h1 className="mb-4 truncate font-display text-2xl font-semibold tracking-tight sm:text-3xl">
        {detail.isLoading ? <span className="inline-block h-8 w-72 animate-pulse rounded bg-raised align-middle" /> : title}
      </h1>

      {!validId ? (
        <div className="rounded-xl border border-line bg-surface p-8 text-center text-muted">
          This title id is not valid.
        </div>
      ) : kind === "anime" && !detail.isLoading && !animeMap ? (
        <div className="rounded-xl border border-line bg-surface p-8">
          <h2 className="font-display text-2xl font-semibold">This anime cannot play through VidFast</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            VidFast plays titles by TMDB or IMDb id. This anime has no match in the anime-lists
            data, so the player has nothing to load.
          </p>
          <Link
            href={`/anime/${id}`}
            className="mt-5 inline-flex h-10 items-center rounded-full border border-line px-5 text-sm hover:border-saffron/60"
          >
            Back to the anime
          </Link>
        </div>
      ) : kind === "anime" && !animeMap ? (
        <div className="flex aspect-video w-full items-center justify-center rounded-xl border border-line bg-surface text-muted">
          <Loader2 className="mr-2 size-5 animate-spin" aria-hidden />
          Finding the TMDB match
        </div>
      ) : player ? (
        <Player
          media={player.media}
          id={player.id}
          season={player.season}
          episode={player.episode}
        />
      ) : null}

      {missingKey && kind !== "movie" ? (
        <p className="mt-4 text-sm text-muted">
          Add a TMDB key to see the episode list.{" "}
          <button onClick={openKeyDialog} className="text-saffron underline underline-offset-2">
            Add TMDB key
          </button>
        </p>
      ) : null}

      {kind === "tv" && player ? (
        <section className="mt-6 rounded-xl border border-line bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="watch-season" className="text-sm text-muted">
                Season
              </label>
              <select
                id="watch-season"
                value={season}
                onChange={(e) => router.push(`/watch/tv/${id}?season=${e.target.value}&episode=1`)}
                className="h-9 rounded-lg border border-line bg-ink px-3 text-sm text-cream focus:border-saffron/70 focus:outline-none"
              >
                {(detail.data?.seasons ?? []).map((s) => (
                  <option key={s.seasonNumber} value={s.seasonNumber}>
                    {s.name}
                  </option>
                ))}
                {!detail.data?.seasons?.some((s) => s.seasonNumber === season) ? (
                  <option value={season}>Season {season}</option>
                ) : null}
              </select>
            </div>
            <div className="flex items-center gap-2">
              {prevEp !== undefined ? (
                <Link
                  href={`/watch/tv/${id}?season=${season}&episode=${prevEp}`}
                  className="inline-flex h-9 items-center gap-1 rounded-full border border-line px-3 text-sm text-cream transition-colors hover:border-saffron/60"
                >
                  <ChevronLeft className="size-4" aria-hidden />
                  Episode {prevEp}
                </Link>
              ) : null}
              {nextEp !== undefined ? (
                <Link
                  href={`/watch/tv/${id}?season=${season}&episode=${nextEp}`}
                  className="inline-flex h-9 items-center gap-1 rounded-full bg-saffron px-3 text-sm font-medium text-ink transition-colors hover:bg-[#ffbe55]"
                >
                  Episode {nextEp}
                  <ChevronRight className="size-4" aria-hidden />
                </Link>
              ) : null}
            </div>
          </div>

          {episodes.isLoading ? (
            <div className="mt-4 space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-10 animate-pulse rounded-lg bg-raised" />
              ))}
            </div>
          ) : episodes.error ? (
            <p className="mt-4 text-sm text-muted">
              {episodes.error instanceof ApiError && episodes.error.code === "missing_key"
                ? "Episode list needs a TMDB key."
                : episodes.error.message}
            </p>
          ) : (
            <div className="mt-4 grid max-h-72 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
              {eps.map((ep) => {
                const active = ep.episodeNumber === episode;
                return (
                  <Link
                    key={ep.episodeNumber}
                    href={`/watch/tv/${id}?season=${season}&episode=${ep.episodeNumber}`}
                    className={`flex items-center gap-3 rounded-lg border px-3 py-2 text-sm transition-colors ${
                      active
                        ? "border-saffron/60 bg-saffron/10 text-saffron"
                        : "border-transparent text-cream/85 hover:border-line hover:bg-raised/60"
                    }`}
                  >
                    <span className="w-8 shrink-0 text-xs tabular-nums opacity-75">
                      {String(ep.episodeNumber).padStart(2, "0")}
                    </span>
                    <span className="truncate">{ep.title}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      ) : null}

      {kind === "anime" && player && animeMap ? (
        <section className="mt-6 rounded-xl border border-line bg-surface p-4">
          <h2 className="text-sm text-muted">Episodes</h2>
          <div className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-10 md:grid-cols-12">
            {animeEpisodes.map((n) => {
              const active = n === episode;
              return (
                <Link
                  key={n}
                  href={`/watch/anime/${id}?episode=${n}&tmdb=${animeMap.tmdbId}&media=${animeMap.mediaType}&season=${animeMap.season}`}
                  className={`flex h-9 items-center justify-center rounded-lg border text-sm transition-colors ${
                    active
                      ? "border-saffron/70 bg-saffron/10 text-saffron"
                      : "border-line text-cream hover:border-saffron/60"
                  }`}
                >
                  {n}
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
}

export default function WatchPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <WatchView />
    </Suspense>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, KeyRound, Play, Star } from "lucide-react";
import { ApiError, openKeyDialog, useApi } from "@/lib/client";
import type { Episode, Kind, MediaDetail } from "@/lib/types";

const KIND_LABEL: Record<Kind, string> = { movie: "Film", tv: "Series", anime: "Anime" };

function formatRuntime(min?: number): string | undefined {
  if (!min) return undefined;
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

function LineSkeleton() {
  return (
    <div className="space-y-3">
      <div className="h-4 w-2/3 animate-pulse rounded bg-raised" />
      <div className="h-4 w-1/2 animate-pulse rounded bg-raised" />
      <div className="h-4 w-3/5 animate-pulse rounded bg-raised" />
    </div>
  );
}

export default function DetailView({ kind, id }: { kind: Kind; id: number }) {
  const url =
    kind === "anime"
      ? `/api/anime?action=detail&id=${id}`
      : `/api/tmdb?action=detail&media=${kind}&id=${id}`;
  const { data, error, isLoading, mutate } = useApi<MediaDetail>(Number.isFinite(id) ? url : null);

  const [pickedSeason, setPickedSeason] = useState<number | null>(null);
  const seasons = data?.seasons ?? [];
  const selectedSeason = pickedSeason ?? seasons[0]?.seasonNumber ?? 1;

  const seasonEpisodes = useApi<{ episodes: Episode[] }>(
    kind === "tv" && data ? `/api/tmdb?action=season&id=${id}&season=${selectedSeason}` : null
  );

  const missingKey = error instanceof ApiError && error.code === "missing_key";

  if (missingKey) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-24 text-center sm:px-8">
        <KeyRound className="mx-auto size-8 text-saffron" aria-hidden />
        <h1 className="mt-4 font-display text-3xl font-semibold">This title needs a TMDB key</h1>
        <p className="mt-3 text-muted">
          Movies and series data comes from TMDB. Add your free API key to view this page.
        </p>
        <button
          onClick={openKeyDialog}
          className="mt-6 h-11 rounded-full bg-saffron px-6 text-sm font-semibold text-ink transition-colors hover:bg-[#ffbe55]"
        >
          Add TMDB key
        </button>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-24 text-center sm:px-8">
        <h1 className="font-display text-3xl font-semibold">Could not load this title</h1>
        <p className="mt-3 text-muted">{error.message}</p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            onClick={() => mutate()}
            className="h-11 rounded-full border border-line px-6 text-sm text-cream hover:border-saffron/60"
          >
            Try again
          </button>
          <Link href="/" className="inline-flex h-11 items-center rounded-full px-4 text-sm text-muted hover:text-cream">
            Back to discover
          </Link>
        </div>
      </div>
    );
  }

  const watchHref = (() => {
    if (kind === "movie") return `/watch/movie/${id}`;
    if (kind === "tv") {
      const first = seasons[0]?.seasonNumber ?? 1;
      return `/watch/tv/${id}?season=${first}&episode=1`;
    }
    if (data?.tmdb) {
      return `/watch/anime/${id}?episode=1&tmdb=${data.tmdb.tmdbId}&media=${data.tmdb.mediaType}&season=${data.tmdb.season}`;
    }
    return null;
  })();

  const animeEpisodeCount = data?.numberOfEpisodes ?? 0;
  const animeEpisodes = Array.from({ length: Math.min(animeEpisodeCount || 0, 300) }, (_, i) => i + 1);

  const metaParts = data
    ? [
        data.year,
        formatRuntime(data.runtime),
        data.format && kind === "anime" ? data.format.toLowerCase() : undefined,
        data.status,
      ].filter(Boolean)
    : [];

  return (
    <div className="relative">
      <div className="relative h-[42vh] max-h-[520px] min-h-[280px] w-full overflow-hidden">
        {data?.backdrop ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={data.backdrop} alt="" className="size-full object-cover object-top opacity-50" />
        ) : (
          <div className="size-full bg-surface" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/55 to-ink/10" />
      </div>

      <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
        <Link
          href="/"
          className="-mt-6 inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-cream"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Back to discover
        </Link>

        <div className="mt-5 flex flex-col gap-8 md:-mt-40 md:flex-row md:items-end">
          <div className="relative aspect-[2/3] w-36 shrink-0 overflow-hidden rounded-xl bg-raised shadow-2xl ring-1 ring-white/10 sm:w-44 md:w-52">
            {data?.poster ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={data.poster} alt={`${data.title} poster`} className="size-full object-cover" />
            ) : (
              <div className="flex size-full items-center justify-center p-4 text-center font-display text-lg text-muted">
                {isLoading ? "" : data?.title}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 pb-1 md:pb-2">
            {isLoading || !data ? (
              <div className="space-y-4">
                <div className="h-10 w-3/4 max-w-lg animate-pulse rounded bg-raised" />
                <div className="h-4 w-56 animate-pulse rounded bg-raised" />
                <LineSkeleton />
              </div>
            ) : (
              <>
                <p className="text-sm text-saffron">{KIND_LABEL[kind]}</p>
                <h1 className="mt-1.5 text-balance font-display text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">
                  {data.title}
                </h1>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-cream/80">
                  {metaParts.map((part) => (
                    <span key={String(part)}>{part}</span>
                  ))}
                  {data.rating ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Star className="size-3.5 fill-saffron text-saffron" aria-hidden />
                      {data.rating.toFixed(1)}
                    </span>
                  ) : null}
                </div>
                {data.tagline ? (
                  <p className="mt-3 font-display text-lg italic text-cream/60">{data.tagline}</p>
                ) : null}
                {data.genres?.length ? (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {data.genres.map((g) => (
                      <span
                        key={g}
                        className="rounded-full border border-line px-3 py-1 text-xs text-cream/85"
                      >
                        {g}
                      </span>
                    ))}
                  </div>
                ) : null}
                <div className="mt-5 flex flex-wrap gap-3">
                  {watchHref ? (
                    <Link
                      href={watchHref}
                      className="inline-flex h-11 items-center gap-2 rounded-full bg-saffron px-6 text-sm font-semibold text-ink transition-colors hover:bg-[#ffbe55]"
                    >
                      <Play className="size-4 fill-ink" aria-hidden />
                      {kind === "movie" ? "Watch now" : "Watch episode 1"}
                    </Link>
                  ) : (
                    <span className="inline-flex h-11 items-center rounded-full border border-line px-5 text-sm text-muted">
                      No VidFast match for this title
                    </span>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {data ? (
          <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <div className="min-w-0 space-y-10">
              {data.overview ? (
                <section>
                  <h2 className="font-display text-2xl font-semibold">Story</h2>
                  <p className="mt-3 max-w-[68ch] whitespace-pre-line text-[15px] leading-relaxed text-cream/80">
                    {data.overview}
                  </p>
                </section>
              ) : null}

              {kind === "anime" && !data.tmdb ? (
                <div className="rounded-xl border border-line bg-surface p-5 text-sm text-muted">
                  VidFast needs a TMDB or IMDb id to play a title. This anime has no TMDB match in the
                  anime-lists data, so playback is not available for it.
                </div>
              ) : null}

              {kind === "anime" && data.tmdb ? (
                <section>
                  <h2 className="font-display text-2xl font-semibold">Episodes</h2>
                  {animeEpisodes.length > 0 ? (
                    <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-8 md:grid-cols-10">
                      {animeEpisodes.map((n) => (
                        <Link
                          key={n}
                          href={`/watch/anime/${id}?episode=${n}&tmdb=${data.tmdb!.tmdbId}&media=${data.tmdb!.mediaType}&season=${data.tmdb!.season}`}
                          className="flex h-10 items-center justify-center rounded-lg border border-line bg-surface text-sm text-cream transition-colors hover:border-saffron/70 hover:text-saffron"
                        >
                          {n}
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <Link
                      href={watchHref ?? "#"}
                      className="mt-4 inline-flex h-10 items-center rounded-lg border border-line bg-surface px-4 text-sm hover:border-saffron/70"
                    >
                      Play episode 1
                    </Link>
                  )}
                </section>
              ) : null}
            </div>

            <aside className="space-y-5 text-sm">
              {kind === "tv" && seasons.length > 0 ? (
                <div className="rounded-xl border border-line bg-surface p-4">
                  <label htmlFor="detail-season" className="text-xs font-medium text-muted">
                    Season
                  </label>
                  <select
                    id="detail-season"
                    value={selectedSeason}
                    onChange={(e) => setPickedSeason(Number(e.target.value))}
                    className="mt-1.5 h-10 w-full rounded-lg border border-line bg-ink px-3 text-sm text-cream focus:border-saffron/70 focus:outline-none"
                  >
                    {seasons.map((s) => (
                      <option key={s.seasonNumber} value={s.seasonNumber}>
                        {s.name} ({s.episodeCount} episodes)
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
              {data.studios?.length ? (
                <div>
                  <p className="text-xs font-medium text-muted">Studio</p>
                  <p className="mt-1 text-cream">{data.studios.join(", ")}</p>
                </div>
              ) : null}
              {data.numberOfSeasons ? (
                <div>
                  <p className="text-xs font-medium text-muted">Seasons</p>
                  <p className="mt-1 text-cream">{data.numberOfSeasons}</p>
                </div>
              ) : null}
              {data.numberOfEpisodes ? (
                <div>
                  <p className="text-xs font-medium text-muted">Episodes</p>
                  <p className="mt-1 text-cream">{data.numberOfEpisodes}</p>
                </div>
              ) : null}
              <div>
                <p className="text-xs font-medium text-muted">Playback</p>
                <p className="mt-1 leading-relaxed text-cream/80">
                  Streams come from third-party providers through VidFast. The built-in proxy
                  handles blocked networks.
                </p>
              </div>
            </aside>
          </div>
        ) : null}

        {kind === "tv" && data ? (
          <section className="mt-12 pb-4">
            <h2 className="font-display text-2xl font-semibold">
              {seasons.find((s) => s.seasonNumber === selectedSeason)?.name ?? "Episodes"}
            </h2>
            <div className="mt-4 divide-y divide-line/70 overflow-hidden rounded-xl border border-line bg-surface">
              {seasonEpisodes.isLoading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="flex gap-4 p-4">
                      <div className="aspect-video w-32 shrink-0 animate-pulse rounded bg-raised" />
                      <div className="flex-1 space-y-2 py-1">
                        <div className="h-4 w-1/2 animate-pulse rounded bg-raised" />
                        <div className="h-3 w-4/5 animate-pulse rounded bg-raised" />
                      </div>
                    </div>
                  ))
                : seasonEpisodes.error
                  ? (
                      <p className="p-5 text-sm text-muted">
                        {seasonEpisodes.error.message}{" "}
                        <button
                          onClick={() => seasonEpisodes.mutate()}
                          className="text-saffron underline underline-offset-2"
                        >
                          Try again
                        </button>
                      </p>
                    )
                  : (seasonEpisodes.data?.episodes ?? []).map((ep) => (
                      <Link
                        key={ep.episodeNumber}
                        href={`/watch/tv/${id}?season=${selectedSeason}&episode=${ep.episodeNumber}`}
                        className="flex gap-4 p-4 transition-colors hover:bg-raised/60"
                      >
                        <div className="relative hidden aspect-video w-36 shrink-0 overflow-hidden rounded-md bg-raised sm:block">
                          {ep.still ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={ep.still} alt="" loading="lazy" className="size-full object-cover" />
                          ) : (
                            <span className="flex size-full items-center justify-center font-display text-xl text-muted">
                              {ep.episodeNumber}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-cream">
                            <span className="text-saffron">{ep.episodeNumber}.</span> {ep.title}
                          </p>
                          <p className="mt-1 text-xs text-muted">
                            {[ep.airDate, formatRuntime(ep.runtime)].filter(Boolean).join(" · ")}
                          </p>
                          {ep.overview ? (
                            <p className="mt-1.5 line-clamp-2 text-sm text-cream/70">{ep.overview}</p>
                          ) : null}
                        </div>
                      </Link>
                    ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}

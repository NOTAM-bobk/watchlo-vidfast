import type { NextRequest } from "next/server";
import type { Episode, MediaDetail, MediaSummary, Season } from "./types";

const BASE = "https://api.themoviedb.org/3";

export class TmdbKeyError extends Error {
  constructor() {
    super("TMDB key is missing");
    this.name = "TmdbKeyError";
  }
}

export class TmdbError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "TmdbError";
    this.status = status;
  }
}

export function img(path: string | null | undefined, size = "w500"): string | undefined {
  return path ? `https://image.tmdb.org/t/p/${size}${path}` : undefined;
}

export async function tmdbGet(
  req: NextRequest,
  path: string,
  params: Record<string, string | number | undefined> = {}
): Promise<any> {
  const bearer = process.env.TMDB_READ_TOKEN?.trim();
  const headerKey = req.headers.get("x-tmdb-key")?.trim();
  const key = headerKey || process.env.TMDB_API_KEY?.trim();
  if (!bearer && !key) throw new TmdbKeyError();

  const url = new URL(`${BASE}${path}`);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (bearer) headers.Authorization = `Bearer ${bearer}`;
  else url.searchParams.set("api_key", key!);

  let res: Response;
  try {
    res = await fetch(url, { headers, next: { revalidate: 300 } });
  } catch {
    throw new TmdbError("Could not reach TMDB", 502);
  }
  if (res.status === 401) throw new TmdbError("TMDB rejected the API key", 401);
  if (!res.ok) throw new TmdbError(`TMDB request failed (${res.status})`, res.status === 404 ? 404 : 502);
  return res.json();
}

export function normMovie(m: any): MediaSummary {
  return {
    id: Number(m.id),
    kind: "movie",
    title: m.title || m.original_title || "Untitled",
    year: m.release_date ? String(m.release_date).slice(0, 4) : undefined,
    poster: img(m.poster_path),
    backdrop: img(m.backdrop_path, "w1280"),
    overview: m.overview || undefined,
    rating: typeof m.vote_average === "number" && m.vote_average > 0 ? Number(m.vote_average.toFixed(1)) : undefined,
  };
}

export function normTv(m: any): MediaSummary {
  return {
    id: Number(m.id),
    kind: "tv",
    title: m.name || m.original_name || "Untitled",
    year: m.first_air_date ? String(m.first_air_date).slice(0, 4) : undefined,
    poster: img(m.poster_path),
    backdrop: img(m.backdrop_path, "w1280"),
    overview: m.overview || undefined,
    rating: typeof m.vote_average === "number" && m.vote_average > 0 ? Number(m.vote_average.toFixed(1)) : undefined,
  };
}

export function movieDetail(d: any): MediaDetail {
  return {
    ...normMovie(d),
    genres: (d.genres ?? []).map((g: any) => g.name).filter(Boolean),
    runtime: d.runtime || undefined,
    status: d.status || undefined,
    tagline: d.tagline || undefined,
  };
}

export function tvDetail(d: any): MediaDetail {
  const seasons: Season[] = (d.seasons ?? [])
    .filter((s: any) => s.season_number > 0 || (s.season_number === 0 && s.episode_count > 0))
    .map((s: any) => ({
      seasonNumber: s.season_number,
      name: s.name || `Season ${s.season_number}`,
      episodeCount: s.episode_count ?? 0,
      poster: img(s.poster_path),
      airDate: s.air_date || undefined,
    }));
  return {
    ...normTv(d),
    genres: (d.genres ?? []).map((g: any) => g.name).filter(Boolean),
    runtime: d.episode_run_time?.[0] || undefined,
    status: d.status || undefined,
    tagline: d.tagline || undefined,
    numberOfEpisodes: d.number_of_episodes || undefined,
    numberOfSeasons: d.number_of_seasons || undefined,
    seasons,
  };
}

export function seasonEpisodes(d: any): Episode[] {
  return (d.episodes ?? []).map((e: any) => ({
    episodeNumber: e.episode_number,
    title: e.name || `Episode ${e.episode_number}`,
    overview: e.overview || undefined,
    still: img(e.still_path, "w300"),
    airDate: e.air_date || undefined,
    runtime: e.runtime || undefined,
  }));
}

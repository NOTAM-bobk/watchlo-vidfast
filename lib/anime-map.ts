import type { AnimeMapping } from "./types";

// Fribb's anime-lists maps AniList ids to TMDB/IMDb ids so VidFast can play anime.
type FribbEntry = {
  anilist_id?: number;
  imdb_id?: string | string[] | null;
  themoviedb_id?: number | { tv?: number; movie?: number } | null;
  season?: { tmdb?: number } | null;
};

const DEFAULT_URL =
  "https://raw.githubusercontent.com/Fribb/anime-lists/master/anime-list-full.json";

let cache: { at: number; entries: Map<number, FribbEntry> } | null = null;
let inflight: Promise<Map<number, FribbEntry>> | null = null;
const TTL_MS = 12 * 60 * 60 * 1000;

async function loadMap(): Promise<Map<number, FribbEntry>> {
  const url = process.env.ANIME_MAP_URL || DEFAULT_URL;
  let res: Response;
  try {
    res = await fetch(url, { cache: "no-store" });
  } catch {
    throw new Error("Could not download the anime id map");
  }
  if (!res.ok) throw new Error(`Anime id map request failed (${res.status})`);
  const list = (await res.json()) as FribbEntry[];
  if (!Array.isArray(list)) throw new Error("Anime id map has an unexpected shape");
  const map = new Map<number, FribbEntry>();
  for (const e of list) {
    if (typeof e.anilist_id === "number") map.set(e.anilist_id, e);
  }
  return map;
}

async function getMap(): Promise<Map<number, FribbEntry>> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.entries;
  if (!inflight) {
    inflight = loadMap()
      .then((entries) => {
        cache = { at: Date.now(), entries };
        return entries;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

export async function mapAnime(anilistId: number): Promise<AnimeMapping | null> {
  let entries: Map<number, FribbEntry>;
  try {
    entries = await getMap();
  } catch {
    return null;
  }
  const entry = entries.get(anilistId);
  if (!entry) return null;

  const tmdb = entry.themoviedb_id;
  let tmdbId: number | undefined;
  let mediaType: "tv" | "movie" = "tv";
  if (typeof tmdb === "number") {
    tmdbId = tmdb;
  } else if (tmdb && typeof tmdb === "object") {
    if (typeof tmdb.tv === "number") {
      tmdbId = tmdb.tv;
      mediaType = "tv";
    } else if (typeof tmdb.movie === "number") {
      tmdbId = tmdb.movie;
      mediaType = "movie";
    }
  }
  const imdbId = Array.isArray(entry.imdb_id) ? entry.imdb_id[0] : entry.imdb_id || undefined;
  if (typeof tmdbId !== "number") return null;

  const season = typeof entry.season?.tmdb === "number" ? entry.season.tmdb : 1;
  return { tmdbId, mediaType, season: season > 0 ? season : 1, imdbId };
}

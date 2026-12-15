import type { MediaDetail, MediaSummary } from "./types";

const ENDPOINT = "https://graphql.anilist.co";

const CARD_FIELDS = `
  id
  title { romaji english }
  description(asHtml: false)
  coverImage { extraLarge large }
  bannerImage
  seasonYear
  averageScore
`;

export async function anilist<T = any>(
  query: string,
  variables: Record<string, unknown> = {}
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ query, variables }),
      next: { revalidate: 600 },
    });
  } catch {
    throw new Error("Could not reach AniList");
  }
  if (!res.ok) {
    const details = await res.json().catch(() => null);
    throw new Error(details?.errors?.[0]?.message || `AniList request failed (${res.status})`);
  }
  const json = await res.json();
  if (json.errors?.length) throw new Error(json.errors[0].message || "AniList error");
  return json.data as T;
}

export function normAnime(m: any): MediaSummary {
  return {
    id: Number(m.id),
    kind: "anime",
    title: m.title?.english || m.title?.romaji || "Untitled",
    year: m.seasonYear ? String(m.seasonYear) : undefined,
    poster: m.coverImage?.extraLarge || m.coverImage?.large || undefined,
    backdrop: m.bannerImage || undefined,
    overview: m.description ? stripHtml(m.description) : undefined,
    rating: typeof m.averageScore === "number" ? Number((m.averageScore / 10).toFixed(1)) : undefined,
  };
}

export function animeDetail(m: any): MediaDetail {
  const base = normAnime(m);
  const episodes = m.episodes || undefined;
  const runtime: number | undefined = m.duration || undefined;
  return {
    ...base,
    genres: (m.genres ?? []).filter(Boolean),
    runtime,
    status: m.status || undefined,
    numberOfEpisodes: episodes,
    studios: (m.studios?.nodes ?? []).map((s: any) => s.name).filter(Boolean),
    format: m.format || undefined,
  };
}

export async function trendingAnime(page = 1, perPage = 16): Promise<MediaSummary[]> {
  const data = await anilist(
    `query($page:Int,$perPage:Int){ Page(page:$page, perPage:$perPage){ media(type:ANIME, sort:TRENDING_DESC, isAdult:false){ ${CARD_FIELDS} } } }`,
    { page, perPage }
  );
  return (data.Page?.media ?? []).map(normAnime);
}

export async function popularAnime(page = 1, perPage = 16): Promise<MediaSummary[]> {
  const data = await anilist(
    `query($page:Int,$perPage:Int){ Page(page:$page, perPage:$perPage){ media(type:ANIME, sort:POPULARITY_DESC, isAdult:false){ ${CARD_FIELDS} } } }`,
    { page, perPage }
  );
  return (data.Page?.media ?? []).map(normAnime);
}

export async function searchAnime(term: string, perPage = 24): Promise<MediaSummary[]> {
  const data = await anilist(
    `query($q:String,$perPage:Int){ Page(page:1, perPage:$perPage){ media(type:ANIME, search:$q, isAdult:false, sort:SEARCH_MATCH){ ${CARD_FIELDS} } } }`,
    { q: term, perPage }
  );
  return (data.Page?.media ?? []).map(normAnime);
}

export async function animeById(id: number): Promise<MediaDetail | null> {
  const data = await anilist(
    `query($id:Int){ Media(id:$id, type:ANIME){
        id title { romaji english } description(asHtml:false) coverImage { extraLarge large } bannerImage
        seasonYear averageScore genres duration format status episodes
        studios(isMain:true){ nodes { name } }
      } }`,
    { id }
  );
  if (!data.Media) return null;
  return animeDetail(data.Media);
}

export function stripHtml(input: string): string {
  return input
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

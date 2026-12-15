export type Kind = "movie" | "tv" | "anime";

export interface MediaSummary {
  id: number;
  kind: Kind;
  title: string;
  year?: string;
  poster?: string;
  backdrop?: string;
  overview?: string;
  rating?: number;
}

export interface Season {
  seasonNumber: number;
  name: string;
  episodeCount: number;
  poster?: string;
  airDate?: string;
}

export interface Episode {
  episodeNumber: number;
  title: string;
  overview?: string;
  still?: string;
  airDate?: string;
  runtime?: number;
}

export interface MediaDetail extends MediaSummary {
  genres: string[];
  runtime?: number;
  status?: string;
  tagline?: string;
  numberOfEpisodes?: number;
  numberOfSeasons?: number;
  seasons?: Season[];
  episodes?: Episode[];
  studios?: string[];
  format?: string;
  tmdb?: AnimeMapping | null;
}

export interface AnimeMapping {
  tmdbId: number;
  mediaType: "tv" | "movie";
  season: number;
  imdbId?: string;
}

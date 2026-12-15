// VidFast mirror domains. Shared by the proxy route and the player UI.
export const VIDFAST_DOMAINS = [
  "vidfast.pro",
  "vidfast.in",
  "vidfast.io",
  "vidfast.me",
  "vidfast.net",
  "vidfast.pm",
  "vidfast.xyz",
  "vidfast.vc",
] as const;

export function serverDomains(): string[] {
  const fromEnv = process.env.VIDFAST_DOMAINS?.split(",")
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
  const list = fromEnv && fromEnv.length > 0 ? fromEnv : [...VIDFAST_DOMAINS];
  return Array.from(new Set(list));
}

export function embedPath(
  media: "movie" | "tv",
  id: string | number,
  season?: number,
  episode?: number
): string {
  if (media === "movie") return `movie/${id}`;
  return `tv/${id}/${season ?? 1}/${episode ?? 1}`;
}

export function directEmbedUrl(
  domain: string,
  media: "movie" | "tv",
  id: string | number,
  season?: number,
  episode?: number
): string {
  return `https://${domain}/${embedPath(media, id, season, episode)}`;
}

export function proxiedEmbedUrl(
  media: "movie" | "tv",
  id: string | number,
  season?: number,
  episode?: number
): string {
  return `/vf/${embedPath(media, id, season, episode)}?autoPlay=true&theme=F2A93B`;
}

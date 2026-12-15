# Watchlo VF

A small streaming discovery app for movies, TV series and anime. It is a trimmed rebuild of
[alfaruqii/watchlo](https://github.com/alfaruqii/watchlo) that plays everything through the
[VidFast](https://vidfast.pro) embed player and adds a reverse proxy so playback can still load when
`vidfast.*` domains are blocked on your network.

Built with Next.js 15 (App Router), React 19, TypeScript and Tailwind CSS 4. Deploys to Vercel or
Cloudflare Workers.

## Features

- **Discover** — trending and top rated movies/series (TMDB) plus trending and popular anime (AniList).
- **Search** — one search box across movies, series and anime.
- **Details** — poster, backdrop, rating, genres, runtime/studios, season and episode lists.
- **Watch** — VidFast embed for movies (`/movie/{id}`), TV (`/tv/{id}/{season}/{episode}`) and anime
  (matched to a TMDB id through Fribb's `anime-lists`).
- **Proxy** — every VidFast page, script, style, image and stream request can go through `/vf/*` on
  this site's own domain. The proxy tries each VidFast mirror in order and falls back when one is
  blocked.
- **Mirror switcher** — if the proxy is blocked, the player toolbar lets you load a direct mirror or
  open the title in a new tab.

## How the proxy works

`GET /vf/<path>?d=<mirror>` forwards the request to `https://<mirror>/<path>`.

1. Mirrors are tried in order (`VIDFAST_DOMAINS`, defaults to `vidfast.pro`, `vidfast.in`,
   `vidfast.io`, `vidfast.me`, `vidfast.net`, `vidfast.pm`, `vidfast.xyz`, `vidfast.vc`).
2. A Cloudflare block page or 403/429/52x response makes the proxy try the next mirror.
3. HTML, CSS, JS and JSON responses are rewritten so links and assets stay inside `/vf/*`.
   HTML also gets a small shim that sends `fetch`, `XMLHttpRequest`, `WebSocket` and link clicks
   through `/vf/*`.
4. Binary responses (video segments, images) stream straight through. `Range` headers are forwarded.
5. If every mirror blocks the server, the player shows a clear message with direct mirror links
   instead of a broken iframe.

### Important limitation

VidFast sits behind Cloudflare and blocks requests from data-center IP ranges. From Vercel,
Cloudflare Workers, a VPS or this build sandbox, `https://vidfast.pro/movie/27205` returns
`403 Attention Required! | Cloudflare`. The proxy handles that case, but it cannot make a blocked
server IP look residential. In practice:

- The proxy works on a host whose IP VidFast accepts.
- The mirror list is the reliable fallback for network blocks (school/ISP DNS blocks).

## Setup

Requires Node.js 20.9 or newer.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Movies and series need a TMDB API key. You can either:

- set `TMDB_API_KEY` (v3 key) or `TMDB_READ_TOKEN` (v4 read token) in `.env.local`, or
- click **Add TMDB key** in the header and paste a key in the browser (stored in `localStorage`).

Get a free key at <https://www.themoviedb.org/settings/api>. Anime data comes from AniList and needs
no key.

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `TMDB_API_KEY` | one of the two | TMDB v3 API key |
| `TMDB_READ_TOKEN` | one of the two | TMDB v4 read access token |
| `VIDFAST_DOMAINS` | no | Comma-separated mirror list, in try order |
| `ANIME_MAP_URL` | no | Override for the Fribb `anime-lists` JSON URL |

## API routes

| Route | Purpose |
| --- | --- |
| `GET /api/tmdb?action=home` | Trending/top movies and series |
| `GET /api/tmdb?action=detail&media=movie\|tv&id=` | Detail for one title |
| `GET /api/tmdb?action=season&id=&season=` | Episode list for a TV season |
| `GET /api/tmdb?action=search&q=` | Movie/series search |
| `GET /api/anime?action=home\|search\|detail\|map` | Anime data and TMDB mapping |
| `GET /vf/*` | VidFast reverse proxy |

## Deploy

### Vercel

Import the repo, add the env vars, deploy. No extra config is needed.

### Cloudflare Workers

```bash
npm run cf:build
npm run cf:deploy
```

Set the same env vars in the Worker settings. `wrangler.jsonc` uses `nodejs_compat`.

## Notes

- Watchlo VF does not host any video. Playback is embedded from third-party providers.
- VidFast is a third-party service and its domains, blocks and parameters can change at any time.
- Anime episode numbers are passed straight to VidFast using the TMDB season from `anime-lists`;
  long-running series with renumbered TMDB seasons may not line up exactly.

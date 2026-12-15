import { NextRequest, NextResponse } from "next/server";
import {
  movieDetail,
  normMovie,
  normTv,
  seasonEpisodes,
  tmdbGet,
  TmdbError,
  TmdbKeyError,
  tvDetail,
} from "@/lib/tmdb";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const action = sp.get("action") ?? "home";

  try {
    if (action === "home") {
      const [tm, tmr, tt, ttr] = await Promise.all([
        tmdbGet(req, "/trending/movie/week"),
        tmdbGet(req, "/movie/top_rated"),
        tmdbGet(req, "/trending/tv/week"),
        tmdbGet(req, "/tv/top_rated"),
      ]);
      return NextResponse.json({
        trendingMovies: (tm.results ?? []).slice(0, 14).map(normMovie),
        topMovies: (tmr.results ?? []).slice(0, 14).map(normMovie),
        trendingTv: (tt.results ?? []).slice(0, 14).map(normTv),
        topTv: (ttr.results ?? []).slice(0, 14).map(normTv),
      });
    }

    if (action === "detail") {
      const media = sp.get("media");
      const id = Number(sp.get("id"));
      if ((media !== "movie" && media !== "tv") || !Number.isFinite(id) || id <= 0) {
        return NextResponse.json({ error: "bad_request" }, { status: 400 });
      }
      const data = await tmdbGet(req, `/${media}/${id}`);
      return NextResponse.json(media === "movie" ? movieDetail(data) : tvDetail(data));
    }

    if (action === "season") {
      const id = Number(sp.get("id"));
      const season = Number(sp.get("season"));
      if (!Number.isFinite(id) || !Number.isFinite(season) || id <= 0) {
        return NextResponse.json({ error: "bad_request" }, { status: 400 });
      }
      const data = await tmdbGet(req, `/tv/${id}/season/${season}`);
      return NextResponse.json({ episodes: seasonEpisodes(data) });
    }

    if (action === "search") {
      const q = (sp.get("q") ?? "").trim();
      if (!q) return NextResponse.json({ results: [] });
      const data = await tmdbGet(req, "/search/multi", {
        query: q,
        include_adult: "false",
        page: 1,
      });
      const results = (data.results ?? [])
        .filter((r: any) => r.media_type === "movie" || r.media_type === "tv")
        .slice(0, 24)
        .map((r: any) => (r.media_type === "movie" ? normMovie(r) : normTv(r)));
      return NextResponse.json({ results });
    }

    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  } catch (err) {
    if (err instanceof TmdbKeyError) {
      return NextResponse.json({ error: "missing_key" }, { status: 401 });
    }
    if (err instanceof TmdbError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}

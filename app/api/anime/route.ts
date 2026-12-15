import { NextRequest, NextResponse } from "next/server";
import {
  animeById,
  popularAnime,
  searchAnime,
  trendingAnime,
} from "@/lib/anilist";
import { mapAnime } from "@/lib/anime-map";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const action = sp.get("action") ?? "home";

  try {
    if (action === "home") {
      const [trending, popular] = await Promise.all([
        trendingAnime(1, 14),
        popularAnime(1, 14),
      ]);
      return NextResponse.json({ trending, popular });
    }

    if (action === "search") {
      const q = (sp.get("q") ?? "").trim();
      if (!q) return NextResponse.json({ results: [] });
      return NextResponse.json({ results: await searchAnime(q) });
    }

    if (action === "detail") {
      const id = Number(sp.get("id"));
      if (!Number.isFinite(id) || id <= 0) {
        return NextResponse.json({ error: "bad_request" }, { status: 400 });
      }
      const detail = await animeById(id);
      if (!detail) return NextResponse.json({ error: "not_found" }, { status: 404 });
      const mapping = await mapAnime(id);
      return NextResponse.json({ ...detail, tmdb: mapping });
    }

    if (action === "map") {
      const id = Number(sp.get("id"));
      if (!Number.isFinite(id) || id <= 0) {
        return NextResponse.json({ error: "bad_request" }, { status: 400 });
      }
      return NextResponse.json({ mapping: await mapAnime(id) });
    }

    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Something went wrong";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

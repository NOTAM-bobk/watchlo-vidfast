import { NextRequest } from "next/server";
import { serverDomains } from "@/lib/vidfast";
import {
  blockedPageHtml,
  isTextContentType,
  kindForContentType,
  rewriteText,
} from "@/lib/rewrite";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const BLOCK_STATUS = new Set([403, 429, 520, 521, 522, 523, 524, 525, 526]);

type RouteContext = { params: Promise<{ path?: string[] }> };

function looksBlocked(status: number, body?: string): boolean {
  if (BLOCK_STATUS.has(status)) return true;
  if (body) {
    const head = body.slice(0, 4000).toLowerCase();
    if (
      head.includes("attention required! | cloudflare") ||
      head.includes("sorry, you have been blocked") ||
      head.includes("cf-error-details") ||
      head.includes("just a moment...")
    ) {
      return true;
    }
  }
  return false;
}

function proxyLocation(location: string, domain: string): string {
  if (location.startsWith("/") && !location.startsWith("//")) {
    const sep = location.includes("?") ? "&" : "?";
    return `/vf${location}${sep}d=${domain}`;
  }
  return rewriteText(location, domain, "other");
}

async function handle(req: NextRequest, ctx: RouteContext, method: string) {
  const { path: rawPath } = await ctx.params;
  const segments = (rawPath ?? []).filter((s) => s !== "");
  if (segments.some((s) => s === ".." || s === ".")) {
    return new Response("Bad path", { status: 400 });
  }
  const pathname = "/" + segments.join("/");

  const sp = new URLSearchParams(req.nextUrl.search);
  const wanted = sp.get("d")?.toLowerCase();
  sp.delete("d");
  const qs = sp.toString();
  const upstreamPath = pathname + (qs ? `?${qs}` : "");

  const domains = serverDomains();
  const candidates =
    wanted && domains.includes(wanted)
      ? [wanted, ...domains.filter((d) => d !== wanted)]
      : domains;

  const wantsHtml = (req.headers.get("accept") ?? "").includes("text/html");
  const hasBody = method !== "GET" && method !== "HEAD";
  const bodyBuffer = hasBody ? await req.arrayBuffer() : undefined;

  const tried: string[] = [];

  for (const domain of candidates) {
    tried.push(domain);
    const headers = new Headers();
    headers.set("user-agent", req.headers.get("user-agent") || UA);
    headers.set("accept", req.headers.get("accept") || "*/*");
    headers.set("accept-language", req.headers.get("accept-language") || "en-US,en;q=0.9");
    headers.set("referer", `https://${domain}/`);
    headers.set("origin", `https://${domain}`);
    for (const h of ["range", "content-type", "if-none-match", "if-modified-since"]) {
      const v = req.headers.get(h);
      if (v) headers.set(h, v);
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    let upstream: Response;
    try {
      upstream = await fetch(`https://${domain}${upstreamPath}`, {
        method,
        headers,
        body: bodyBuffer && bodyBuffer.byteLength > 0 ? bodyBuffer : undefined,
        redirect: "manual",
        signal: controller.signal,
        cache: "no-store",
      });
    } catch {
      clearTimeout(timer);
      continue;
    }
    clearTimeout(timer);

    const status = upstream.status;
    const contentType = upstream.headers.get("content-type") ?? "";

    if (status >= 300 && status < 400) {
      const location = upstream.headers.get("location");
      if (location) {
        return new Response(null, {
          status: status === 301 || status === 308 ? status : 302,
          headers: {
            location: proxyLocation(location, domain),
            "x-watchlo-mirror": domain,
          },
        });
      }
    }

    if (!isTextContentType(contentType)) {
      if (looksBlocked(status)) {
        await upstream.body?.cancel().catch(() => {});
        continue;
      }
      const out = new Headers();
      out.set("content-type", contentType || "application/octet-stream");
      out.set("x-watchlo-mirror", domain);
      for (const h of ["content-range", "accept-ranges", "cache-control", "etag", "last-modified"]) {
        const v = upstream.headers.get(h);
        if (v) out.set(h, v);
      }
      if (status >= 400) {
        out.set("cache-control", "no-store");
      }
      return new Response(method === "HEAD" ? null : upstream.body, { status, headers: out });
    }

    const text = await upstream.text();
    if (looksBlocked(status, text)) {
      continue;
    }

    const kind = kindForContentType(contentType);
    const rewritten = rewriteText(text, domain, kind);
    const out = new Headers();
    const isHtml = kind === "html";
    out.set(
      "content-type",
      contentType.includes("charset") || !(isHtml || kind === "css" || kind === "js" || kind === "json")
        ? contentType || "text/plain"
        : `${contentType}; charset=utf-8`
    );
    out.set("cache-control", isHtml ? "no-store" : "public, max-age=300");
    out.set("x-watchlo-mirror", domain);
    return new Response(method === "HEAD" ? null : rewritten, { status, headers: out });
  }

  if (wantsHtml) {
    return new Response(
      blockedPageHtml(pathname, candidates, `Tried: ${tried.join(", ")}. Every mirror returned a block page.`),
      {
        status: 502,
        headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
      }
    );
  }
  return Response.json(
    { error: "upstream_blocked", tried, message: "VidFast mirrors refused the request from this server." },
    { status: 502 }
  );
}

export async function GET(req: NextRequest, ctx: RouteContext) {
  return handle(req, ctx, "GET");
}
export async function HEAD(req: NextRequest, ctx: RouteContext) {
  return handle(req, ctx, "HEAD");
}
export async function POST(req: NextRequest, ctx: RouteContext) {
  return handle(req, ctx, "POST");
}
export async function PUT(req: NextRequest, ctx: RouteContext) {
  return handle(req, ctx, "PUT");
}
export async function PATCH(req: NextRequest, ctx: RouteContext) {
  return handle(req, ctx, "PATCH");
}
export async function DELETE(req: NextRequest, ctx: RouteContext) {
  return handle(req, ctx, "DELETE");
}
export async function OPTIONS(req: NextRequest, ctx: RouteContext) {
  return handle(req, ctx, "OPTIONS");
}

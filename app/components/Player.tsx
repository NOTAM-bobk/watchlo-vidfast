"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, ExternalLink, RefreshCw } from "lucide-react";
import { VIDFAST_DOMAINS, directEmbedUrl, embedPath } from "@/lib/vidfast";

type Source = "proxy" | (typeof VIDFAST_DOMAINS)[number];

interface PlayerProps {
  media: "movie" | "tv";
  id: number | string;
  season?: number;
  episode?: number;
}

export default function Player({ media, id, season, episode }: PlayerProps) {
  const [source, setSource] = useState<Source>("proxy");
  const [nonce, setNonce] = useState(0);
  const [blocked, setBlocked] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const path = embedPath(media, id, season, episode);
  const isProxy = source === "proxy";
  const proxySrc = `/vf/${path}?autoPlay=true&theme=F2A93B`;
  const directSrc = directEmbedUrl(isProxy ? VIDFAST_DOMAINS[0] : source, media, id, season, episode);
  const src = `${isProxy ? proxySrc : `${directSrc}?autoPlay=true&theme=F2A93B`}`;

  useEffect(() => {
    setBlocked(false);
  }, [source, nonce, path]);

  function onLoad() {
    try {
      const doc = iframeRef.current?.contentDocument;
      if (doc && doc.title === "Proxy blocked") setBlocked(true);
    } catch {
      // cross-origin direct mirror: nothing to inspect
    }
  }

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-black shadow-2xl">
      {blocked ? (
        <div className="flex flex-col gap-3 border-b border-saffron/30 bg-saffron/10 px-4 py-3 text-sm text-cream sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-saffron" aria-hidden />
            <span>
              VidFast blocked this server&apos;s IP. The proxy cannot fetch a page from a data
              center. Try a direct mirror, or open it in a new tab.
            </span>
          </p>
          <a
            href={`https://${VIDFAST_DOMAINS[0]}/${path}?autoPlay=true`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full bg-saffron px-4 text-sm font-medium text-ink hover:bg-[#ffbe55]"
          >
            Open on {VIDFAST_DOMAINS[0]}
            <ExternalLink className="size-3.5" aria-hidden />
          </a>
        </div>
      ) : null}

      <div className="relative aspect-video w-full bg-black">
        <iframe
          key={`${src}-${nonce}`}
          ref={iframeRef}
          src={src}
          title="Video player"
          className="absolute inset-0 size-full border-0"
          allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
          allowFullScreen
          referrerPolicy="origin"
          onLoad={onLoad}
        />
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-line bg-surface px-3 py-2.5 text-sm">
        <span className="text-xs text-muted">Source</span>
        <button
          onClick={() => setSource("proxy")}
          className={`h-8 rounded-full border px-3 text-xs font-medium transition-colors ${
            isProxy
              ? "border-saffron bg-saffron/15 text-saffron"
              : "border-line text-muted hover:text-cream"
          }`}
          title="Load VidFast through this site's /vf proxy route"
        >
          Proxy (this site)
        </button>
        <label className="sr-only" htmlFor="mirror">
          Direct mirror
        </label>
        <select
          id="mirror"
          value={isProxy ? "" : source}
          onChange={(e) => {
            const v = e.target.value;
            if (v) setSource(v as Source);
          }}
          className="h-8 rounded-full border border-line bg-ink px-3 text-xs text-muted focus:border-saffron/70 focus:outline-none"
        >
          <option value="" disabled>
            Direct mirror
          </option>
          {VIDFAST_DOMAINS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <div className="ml-auto flex items-center gap-3">
          <button
            onClick={() => setNonce((n) => n + 1)}
            className="inline-flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-cream"
          >
            <RefreshCw className="size-3.5" aria-hidden />
            Reload
          </button>
          <a
            href={directSrc}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-cream"
          >
            <ExternalLink className="size-3.5" aria-hidden />
            Open directly
          </a>
        </div>
      </div>
    </div>
  );
}

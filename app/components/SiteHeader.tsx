"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { KeyRound, Search, X } from "lucide-react";
import { mutate } from "swr";
import {
  KEY_EVENT,
  OPEN_KEY_EVENT,
  getTmdbKey,
  openKeyDialog,
  saveTmdbKey,
} from "@/lib/client";

function HeaderSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [value, setValue] = useState("");

  useEffect(() => {
    if (pathname === "/search") setValue(searchParams.get("q") ?? "");
  }, [pathname, searchParams]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const q = value.trim();
    if (q) router.push(`/search?q=${encodeURIComponent(q)}`);
  }

  return (
    <form onSubmit={submit} className="relative w-full max-w-xs" role="search">
      <Search
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
        aria-hidden
      />
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search titles"
        aria-label="Search movies, series and anime"
        className="h-9 w-full rounded-full border border-line bg-surface/80 pl-9 pr-3 text-sm text-cream placeholder:text-muted/80 transition-colors focus:border-saffron/70 focus:outline-none"
      />
    </form>
  );
}

function KeyDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setValue(getTmdbKey());
      const t = setTimeout(() => inputRef.current?.focus(), 30);
      return () => clearTimeout(t);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  function save() {
    saveTmdbKey(value.trim());
    mutate(() => true);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/80 px-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="key-dialog-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 id="key-dialog-title" className="font-display text-2xl font-semibold">
              TMDB API key
            </h2>
            <p className="mt-1 text-sm text-muted">
              Movies and series data comes from TMDB. Anime works without a key.
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-1.5 text-muted transition-colors hover:bg-raised hover:text-cream"
          >
            <X className="size-4" />
          </button>
        </div>
        <label htmlFor="tmdb-key" className="text-xs font-medium text-muted">
          API key or v4 read access token
        </label>
        <input
          id="tmdb-key"
          ref={inputRef}
          type="password"
          autoComplete="off"
          spellCheck={false}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") save();
          }}
          placeholder="Paste your key"
          className="mt-1.5 h-11 w-full rounded-lg border border-line bg-ink px-3 text-sm text-cream placeholder:text-muted/70 focus:border-saffron/70 focus:outline-none"
        />
        <p className="mt-2 text-xs leading-relaxed text-muted">
          Keys are stored only in this browser and sent to this site&apos;s own API routes. Get a
          free key at{" "}
          <a
            href="https://www.themoviedb.org/settings/api"
            target="_blank"
            rel="noopener noreferrer"
            className="text-saffron underline underline-offset-2"
          >
            themoviedb.org/settings/api
          </a>
          . You can also set <code className="text-cream">TMDB_API_KEY</code> on the server.
        </p>
        <div className="mt-5 flex items-center justify-between gap-3">
          <button
            onClick={() => {
              saveTmdbKey("");
              mutate(() => true);
              setValue("");
            }}
            className="text-sm text-muted transition-colors hover:text-cream"
          >
            Clear key
          </button>
          <button
            onClick={save}
            className="h-10 rounded-full bg-saffron px-5 text-sm font-medium text-ink transition-colors hover:bg-[#ffbe55]"
          >
            Save key
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SiteHeader() {
  const pathname = usePathname();
  const [hasKey, setHasKey] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    const sync = () => setHasKey(Boolean(getTmdbKey()));
    sync();
    const open = () => setDialogOpen(true);
    window.addEventListener(KEY_EVENT, sync);
    window.addEventListener(OPEN_KEY_EVENT, open);
    return () => {
      window.removeEventListener(KEY_EVENT, sync);
      window.removeEventListener(OPEN_KEY_EVENT, open);
    };
  }, []);

  const linkClass = (active: boolean) =>
    `rounded-full px-3 py-1.5 text-sm transition-colors ${
      active ? "bg-raised text-cream" : "text-muted hover:text-cream"
    }`;

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-line/60 bg-ink/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-4 px-5 sm:px-8">
          <Link href="/" className="flex items-baseline gap-1.5" aria-label="Watchlo VF home">
            <span className="font-display text-[26px] font-semibold leading-none tracking-tight">
              Watchlo
            </span>
            <span className="mb-0.5 inline-block size-2 rounded-full bg-saffron" aria-hidden />
          </Link>

          <nav className="ml-2 hidden items-center gap-1 sm:flex" aria-label="Main">
            <Link href="/#movies" className={linkClass(pathname === "/")}>
              Discover
            </Link>
            <Link href="/#anime" className={linkClass(false)}>
              Anime
            </Link>
          </nav>

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <div className="hidden w-52 md:block lg:w-64">
              <Suspense fallback={<div className="h-9" />}>
                <HeaderSearch />
              </Suspense>
            </div>
            <button
              onClick={openKeyDialog}
              className={`flex h-9 shrink-0 items-center gap-2 rounded-full border px-3 text-xs font-medium transition-colors ${
                hasKey
                  ? "border-line text-muted hover:border-saffron/50 hover:text-cream"
                  : "border-saffron/60 text-saffron hover:bg-saffron/10"
              }`}
              title="Set your TMDB API key"
            >
              <KeyRound className="size-3.5" aria-hidden />
              <span>{hasKey ? "Key saved" : "Add TMDB key"}</span>
            </button>
          </div>
        </div>
        <div className="border-t border-line/40 px-5 py-2 md:hidden">
          <Suspense fallback={<div className="h-9" />}>
            <HeaderSearch />
          </Suspense>
        </div>
      </header>
      <KeyDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </>
  );
}

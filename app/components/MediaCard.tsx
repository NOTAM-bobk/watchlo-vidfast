import Link from "next/link";
import { Star } from "lucide-react";
import type { MediaSummary } from "@/lib/types";

const KIND_LABEL: Record<string, string> = { movie: "Film", tv: "Series", anime: "Anime" };

const SIZES = "w-[148px] shrink-0 snap-start sm:w-[168px] lg:w-[184px]";

export default function MediaCard({ item, fluid = false }: { item: MediaSummary; fluid?: boolean }) {
  return (
    <Link href={`/${item.kind}/${item.id}`} className={`group block ${fluid ? "w-full" : SIZES}`}>
      <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-raised ring-1 ring-white/5">
        {item.poster ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.poster}
            alt=""
            loading="lazy"
            className="size-full object-cover transition duration-300 group-hover:scale-[1.035]"
          />
        ) : (
          <div className="flex size-full items-center justify-center p-4 text-center font-display text-lg text-muted">
            {item.title}
          </div>
        )}
        <div className="absolute inset-0 rounded-lg ring-1 ring-inset ring-white/0 transition group-hover:ring-saffron/60" />
        {item.rating ? (
          <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-ink/80 px-2 py-0.5 text-[11px] font-medium text-cream backdrop-blur">
            <Star className="size-3 fill-saffron text-saffron" aria-hidden />
            {item.rating.toFixed(1)}
          </span>
        ) : null}
      </div>
      <div className="mt-2.5 px-0.5">
        <p className="line-clamp-1 text-sm font-medium text-cream">{item.title}</p>
        <p className="mt-0.5 text-xs text-muted">
          {[item.year, KIND_LABEL[item.kind]].filter(Boolean).join(" · ")}
        </p>
      </div>
    </Link>
  );
}

export function CardSkeleton({ fluid = false }: { fluid?: boolean }) {
  return (
    <div className={fluid ? "w-full" : SIZES}>
      <div className="aspect-[2/3] animate-pulse rounded-lg bg-raised" />
      <div className="mt-2.5 h-3.5 w-4/5 animate-pulse rounded bg-raised" />
      <div className="mt-2 h-3 w-2/5 animate-pulse rounded bg-raised" />
    </div>
  );
}

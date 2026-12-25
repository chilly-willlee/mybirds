"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { PhotoGallery } from "./photo-gallery";
import { usePhotos } from "@/hooks/use-photos";
import { findGroup, photoCredit, photoUrl } from "@/lib/photos/photos";
import type { UserPhoto } from "@/lib/photos/types";

const SLIDE_SIZES = [640, 900, 1200] as const;

function ArrowButton({ direction, onClick }: { direction: "previous" | "next"; onClick: () => void }) {
  const isPrevious = direction === "previous";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={isPrevious ? "Previous photo" : "Next photo"}
      className={`absolute top-1/2 -translate-y-1/2 ${isPrevious ? "left-3" : "right-3"} hidden [@media(hover:hover)]:flex items-center justify-center w-9 h-9 rounded-full bg-black/50 hover:bg-black/70 text-white transition-colors cursor-pointer`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="w-5 h-5"
      >
        <path d={isPrevious ? "m15 5-7 7 7 7" : "m9 5 7 7-7 7"} />
      </svg>
    </button>
  );
}

export function PhotoCarousel({ pickIds, initialPhotos }: { pickIds: string[]; initialPhotos: UserPhoto[] }) {
  const { photos, groups, update } = usePhotos(initialPhotos);
  const [selected, setSelected] = useState<UserPhoto | null>(null);
  const [scrolledTo, setScrolledTo] = useState(0);
  const trackRef = useRef<HTMLUListElement>(null);
  const closeGallery = useCallback(() => setSelected(null), []);

  const slides = pickIds.flatMap((id) => photos.find((p) => p.sourceId === id && !p.hidden) ?? []);
  const active = Math.min(scrolledTo, slides.length - 1);
  const group = selected && findGroup(groups, selected.parentScientificName);

  function goTo(index: number) {
    const track = trackRef.current;
    track?.scrollTo({ left: index * track.clientWidth });
  }

  return (
    <>
      {slides.length > 0 && (
        <section aria-label="From your photos" className="-mx-4 -mt-4 md:mx-0 md:mt-0 mb-4">
          <div className="relative">
            <ul
              ref={trackRef}
              onScroll={(e) => setScrolledTo(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
              className="flex overflow-x-auto snap-x snap-mandatory overscroll-x-contain motion-safe:scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:rounded-lg"
            >
              {slides.map((p, i) => (
                <li key={p.sourceId} className="relative w-full flex-shrink-0 snap-start snap-always">
                  <button
                    type="button"
                    onClick={() => setSelected(p)}
                    title={photoCredit(p)}
                    aria-label={`View photos of ${p.commonName}`}
                    className="block w-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-forest"
                  >
                    <img
                      src={photoUrl(p.sourceId, 900)}
                      srcSet={SLIDE_SIZES.map((size) => `${photoUrl(p.sourceId, size)} ${size}w`).join(", ")}
                      sizes="(min-width: 672px) 640px, 100vw"
                      alt=""
                      loading={Math.abs(i - active) <= 1 ? "eager" : "lazy"}
                      className="w-full aspect-[3/2] md:aspect-[2/1] object-cover bg-sage"
                    />
                  </button>
                </li>
              ))}
            </ul>
            {active > 0 && <ArrowButton direction="previous" onClick={() => goTo(active - 1)} />}
            {active < slides.length - 1 && <ArrowButton direction="next" onClick={() => goTo(active + 1)} />}
          </div>

          {slides.length > 1 && (
            <div aria-hidden="true" className="flex justify-center gap-1.5 pt-2">
              {slides.map((p, i) => (
                <span
                  key={p.sourceId}
                  className={`w-1.5 h-1.5 rounded-full transition-colors ${i === active ? "bg-forest" : "bg-gray-300"}`}
                />
              ))}
            </div>
          )}
          <div className="flex items-center justify-between gap-3 px-4 md:px-0 pt-1">
            <div className="min-w-0">
              <p className="text-[11px] leading-tight text-slate">From your photos</p>
              <p className="text-sm font-medium truncate">{slides[active].commonName}</p>
            </div>
            <Link href="/lifelist" className="flex-shrink-0 py-2 text-sm text-forest hover:text-forest-light">
              See all
            </Link>
          </div>
        </section>
      )}

      {selected && group && (
        <PhotoGallery
          key={selected.sourceId}
          title={group.commonName}
          photos={group.photos}
          startId={selected.sourceId}
          onClose={closeGallery}
          onUpdate={update}
        />
      )}
    </>
  );
}

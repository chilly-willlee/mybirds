"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { CarouselDots, CarouselSlide, CarouselTrack, useCarousel } from "./carousel";
import { PhotoGallery } from "./photo-gallery";
import { usePhotos } from "@/hooks/use-photos";
import { findGroup, photoCredit, photoUrl } from "@/lib/photos/photos";
import type { UserPhoto } from "@/lib/photos/types";

const SLIDE_SIZES = [640, 900, 1200] as const;

export function PhotoCarousel({ pickIds, initialPhotos }: { pickIds: string[]; initialPhotos: UserPhoto[] }) {
  const { photos, groups, update } = usePhotos(initialPhotos);
  const [selected, setSelected] = useState<UserPhoto | null>(null);
  const closeGallery = useCallback(() => setSelected(null), []);

  const slides = pickIds.flatMap((id) => photos.find((p) => p.sourceId === id && !p.hidden) ?? []);
  const carousel = useCarousel(slides.length);
  const { active } = carousel;
  const group = selected && findGroup(groups, selected.parentScientificName);

  return (
    <>
      {slides.length > 0 && (
        <section aria-label="From your photos" className="-mx-4 -mt-4 md:mx-0 md:mt-0 mb-4">
          <CarouselTrack carousel={carousel} className="md:rounded-lg">
            {slides.map((p, i) => (
              <CarouselSlide key={p.sourceId}>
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
              </CarouselSlide>
            ))}
          </CarouselTrack>
          <CarouselDots carousel={carousel} />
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

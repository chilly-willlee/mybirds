"use client";

import { useCallback, useState } from "react";
import { CarouselDots, CarouselSlide, CarouselTrack, useCarousel } from "./carousel";
import { PhotoGallery } from "./photo-gallery";
import { usePhotos } from "@/hooks/use-photos";
import { findGroup, photoCredit, photoUrl } from "@/lib/photos/photos";
import type { UserPhoto } from "@/lib/photos/types";

const SLIDE_SIZES = [640, 900, 1200] as const;

function SlidePhoto({ photo, eager }: { photo: UserPhoto; eager: boolean }) {
  const [portrait, setPortrait] = useState(!!photo.width && !!photo.height && photo.height >= photo.width);

  const measure = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth) setPortrait(img.naturalHeight >= img.naturalWidth);
  }, []);

  return (
    <span className="relative block w-full aspect-[3/2] md:aspect-[2/1] overflow-hidden bg-charcoal">
      {portrait && (
        <img
          src={photoUrl(photo.sourceId, 320)}
          alt=""
          loading={eager ? "eager" : "lazy"}
          className="absolute inset-0 w-full h-full object-cover scale-125 blur-xl brightness-75"
        />
      )}
      <img
        ref={measure}
        onLoad={(e) => measure(e.currentTarget)}
        src={photoUrl(photo.sourceId, 900)}
        srcSet={SLIDE_SIZES.map((size) => `${photoUrl(photo.sourceId, size)} ${size}w`).join(", ")}
        sizes="(min-width: 672px) 640px, 100vw"
        alt=""
        loading={eager ? "eager" : "lazy"}
        className={`relative w-full h-full ${portrait ? "object-contain" : "object-cover"}`}
      />
    </span>
  );
}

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
        <section aria-label="From your photos" className="-mt-1 md:mt-0 mb-4">
          <h2 className="mb-2 text-lg font-semibold leading-tight">From your photos</h2>
          <div className="relative -mx-4 md:mx-0">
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
                    <SlidePhoto photo={p} eager={Math.abs(i - active) <= 1} />
                  </button>
                </CarouselSlide>
              ))}
            </CarouselTrack>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-4 px-4 pt-10 pb-3 md:rounded-b-lg bg-gradient-to-t from-black/65 to-transparent text-white">
              <p className="min-w-0 truncate text-sm font-semibold">{slides[active].commonName}</p>
              <CarouselDots carousel={carousel} onPhoto />
            </div>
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

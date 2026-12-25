"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { PhotoGallery } from "./photo-gallery";
import { usePhotos } from "@/hooks/use-photos";
import { findGroup, photoCredit, photoUrl, pickHighlights } from "@/lib/photos/photos";
import type { UserPhoto } from "@/lib/photos/types";

export function PhotoStrip({ initialPhotos }: { initialPhotos: UserPhoto[] }) {
  const { photos, groups, update } = usePhotos(initialPhotos);
  const [selected, setSelected] = useState<UserPhoto | null>(null);
  const closeGallery = useCallback(() => setSelected(null), []);

  const highlights = pickHighlights(photos);
  const group = selected && findGroup(groups, selected.parentScientificName);

  return (
    <>
      {highlights.length > 0 && (
        <section className="mb-6">
          <div className="flex items-baseline justify-between mb-2">
            <h2 className="font-semibold">From your photos</h2>
            <Link href="/lifelist" className="text-sm text-forest hover:text-forest-light">See all</Link>
          </div>
          <ul className="flex gap-2 overflow-x-auto p-1 -m-1 pb-2">
            {highlights.map((p) => (
              <li key={p.sourceId} className="flex-shrink-0 w-36">
                <button
                  type="button"
                  onClick={() => setSelected(p)}
                  title={photoCredit(p)}
                  className="block w-full text-left rounded-lg cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-forest"
                >
                  <img
                    src={photoUrl(p.sourceId, 320)}
                    alt=""
                    loading="lazy"
                    className="w-36 h-28 object-cover rounded-lg border border-border bg-warm-white"
                  />
                  <span className="block mt-1 text-xs font-medium truncate">{p.commonName}</span>
                </button>
              </li>
            ))}
          </ul>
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

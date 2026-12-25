"use client";

import { useCallback, useState } from "react";
import { PhotoCover } from "@/components/photos/photo-cover";
import { PhotoGallery } from "@/components/photos/photo-gallery";
import { usePhotos } from "@/hooks/use-photos";
import { findGroup } from "@/lib/photos/photos";
import type { UserPhoto } from "@/lib/photos/types";

export function OwnBirdPhoto({ photos }: { photos: UserPhoto[] }) {
  const { groups, update } = usePhotos(photos);
  const [open, setOpen] = useState(false);
  const closeGallery = useCallback(() => setOpen(false), []);

  const group = findGroup(groups, photos[0].parentScientificName);
  if (!group) return null;

  return (
    <div className="flex-shrink-0 w-24">
      <PhotoCover group={group} onOpen={() => setOpen(true)} className="w-24 h-24" />
      <p className="mt-1 text-[10px] leading-tight text-slate">From your photos</p>
      {open && (
        <PhotoGallery
          title={group.commonName}
          photos={group.photos}
          onClose={closeGallery}
          onUpdate={update}
        />
      )}
    </div>
  );
}

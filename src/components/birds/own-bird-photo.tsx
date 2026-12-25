"use client";

import { useCallback, useState } from "react";
import { PersonIcon } from "@/components/icons/card-icons";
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
    <div className="relative w-24 h-24">
      <PhotoCover group={group} onOpen={() => setOpen(true)} className="w-24 h-24" />
      <span
        title="Your photo"
        className="pointer-events-none absolute bottom-1 left-1 flex items-center justify-center w-6 h-6 rounded-full bg-forest text-white"
      >
        <PersonIcon className="w-3.5 h-3.5" />
        <span className="sr-only">Your photo</span>
      </span>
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

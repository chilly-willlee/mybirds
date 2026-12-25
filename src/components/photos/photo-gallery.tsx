"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { formatPhotoDate, photoCredit, photoPageUrl, photoUrl } from "@/lib/photos/photos";
import type { UserPhoto } from "@/lib/photos/types";

const LARGE_SIZES = [900, 1200, 1800, 2400] as const;

interface PhotoGalleryProps {
  title: string;
  photos: UserPhoto[];
  startId?: string;
  onClose: () => void;
  onUpdate: (sourceId: string, change: { hidden: boolean } | { isCover: true }) => Promise<boolean>;
}

export function PhotoGallery({ title, photos, startId, onClose, onUpdate }: PhotoGalleryProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [currentId, setCurrentId] = useState(startId ?? photos[0]?.sourceId);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const index = Math.max(0, photos.findIndex((p) => p.sourceId === currentId));
  const photo = photos[index];

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  useEffect(() => {
    if (!photo) onClose();
  }, [photo, onClose]);

  if (!photo) return null;

  const step = (delta: number) => {
    setFailed(false);
    setCurrentId(photos[(index + delta + photos.length) % photos.length].sourceId);
  };

  async function save(change: { hidden: boolean } | { isCover: true }) {
    const next = "hidden" in change ? photos[index + 1] ?? photos[index - 1] : photo;
    setSaving(true);
    const ok = await onUpdate(photo.sourceId, change);
    setSaving(false);
    setFailed(!ok);
    if (ok && next) setCurrentId(next.sourceId);
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label={`${title} photos`}
      onClose={onClose}
      onClick={(e) => e.target === dialogRef.current && dialogRef.current.close()}
      onKeyDown={(e) => {
        if (photos.length < 2) return;
        if (e.key === "ArrowLeft") step(-1);
        if (e.key === "ArrowRight") step(1);
      }}
      className="m-auto w-[min(100vw-1rem,64rem)] max-w-none max-h-[calc(100dvh-1rem)] rounded-xl bg-surface text-charcoal p-0 backdrop:bg-black/70"
    >
      <div className="p-3 sm:p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold">
            {title}
            {photos.length > 1 && (
              <span className="ml-2 text-sm font-normal text-slate">
                {index + 1} of {photos.length}
              </span>
            )}
          </h2>
          <Button variant="secondary" size="sm" onClick={() => dialogRef.current?.close()}>
            Close
          </Button>
        </div>

        <img
          key={photo.sourceId}
          src={photoUrl(photo.sourceId, 1200)}
          srcSet={LARGE_SIZES.map((s) => `${photoUrl(photo.sourceId, s)} ${s}w`).join(", ")}
          sizes="(min-width: 1040px) 992px, 100vw"
          alt={photo.commonName}
          className="w-full h-[45dvh] sm:h-[min(65dvh,42rem)] object-contain bg-warm-white rounded-lg"
        />

        <div className="text-sm space-y-0.5">
          {photo.commonName !== title && <p className="font-medium">{photo.commonName}</p>}
          <p>
            {photo.ratingCount > 0
              ? `★ ${photo.averageRating?.toFixed(1)} (${photo.ratingCount} ${photo.ratingCount === 1 ? "rating" : "ratings"})`
              : "Not rated yet"}
            {photo.observedOn && ` · ${formatPhotoDate(photo.observedOn)}`}
          </p>
          {photo.location && <p className="text-slate">{photo.location}</p>}
          <p className="text-xs text-slate">
            <a
              href={photoPageUrl(photo.sourceId)}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-forest underline underline-offset-2"
            >
              {photoCredit(photo)} (ML{photo.sourceId})
            </a>
          </p>
        </div>

        {failed && <p className="text-sm text-red-600">Couldn&apos;t save that change. Please try again.</p>}

        <div className="flex flex-wrap items-center gap-2">
          {photos.length > 1 && (
            <>
              <Button variant="secondary" size="sm" onClick={() => step(-1)}>Previous</Button>
              <Button variant="secondary" size="sm" onClick={() => step(1)}>Next</Button>
            </>
          )}
          <span className="flex-1" />
          {!photo.hidden && photos.length > 1 && (
            <Button
              variant="secondary"
              size="sm"
              disabled={saving || photo.isCover}
              onClick={() => save({ isCover: true })}
            >
              {photo.isCover ? "Cover photo" : "Use as cover"}
            </Button>
          )}
          <Button variant="secondary" size="sm" disabled={saving} onClick={() => save({ hidden: !photo.hidden })}>
            {photo.hidden ? "Unhide" : "Hide"}
          </Button>
        </div>
      </div>
    </dialog>
  );
}

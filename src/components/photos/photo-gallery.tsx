"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { CarouselDots, CarouselSlide, CarouselTrack, useCarousel } from "./carousel";
import { formatPhotoDate, photoCredit, photoPageUrl, photoUrl } from "@/lib/photos/photos";
import type { UserPhoto } from "@/lib/photos/types";

const LARGE_SIZES = [900, 1200, 1800, 2400] as const;
const MAX_DOTS = 10;
const UNDO_MS = 6000;

const textButtonClass =
  "py-1 text-forest hover:text-forest-light hover:underline underline-offset-2 transition-colors cursor-pointer disabled:text-slate disabled:no-underline disabled:cursor-default";

interface PhotoGalleryProps {
  title: string;
  photos: UserPhoto[];
  startId?: string;
  onClose: () => void;
  onUpdate: (sourceId: string, change: { hidden: boolean } | { isCover: true }) => Promise<boolean>;
}

function Divider() {
  return <span aria-hidden="true" className="text-gray-300">|</span>;
}

export function PhotoGallery({ title, photos, startId, onClose, onUpdate }: PhotoGalleryProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [order] = useState(() => photos.map((p) => p.sourceId));
  const [removed, setRemoved] = useState<string[]>([]);
  const [undoId, setUndoId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const pendingHide = useRef<string | null>(null);
  const returnTo = useRef<string | null>(null);

  const slides = order.flatMap((id) => (removed.includes(id) ? [] : photos.find((p) => p.sourceId === id) ?? []));
  const [startIndex] = useState(() => Math.max(0, order.indexOf(startId ?? "")));
  const carousel = useCarousel(slides.length, startIndex);
  const { active, goTo } = carousel;
  const photo: UserPhoto | undefined = slides[active];

  const restore = useCallback((id: string) => {
    returnTo.current = id;
    setRemoved((ids) => ids.filter((x) => x !== id));
  }, []);

  const latestUpdate = useRef(onUpdate);
  useEffect(() => {
    latestUpdate.current = onUpdate;
  });

  const commitHide = useCallback(async () => {
    const id = pendingHide.current;
    if (!id) return;
    pendingHide.current = null;
    setUndoId((current) => (current === id ? null : current));
    if (!(await latestUpdate.current(id, { hidden: true }))) {
      restore(id);
      setFailed(true);
    }
  }, [restore]);

  useLayoutEffect(() => {
    dialogRef.current?.showModal();
    dialogRef.current?.focus();
    goTo(startIndex, "instant");
  }, [goTo, startIndex]);

  useLayoutEffect(() => {
    if (!returnTo.current) return;
    const index = slides.findIndex((p) => p.sourceId === returnTo.current);
    if (index < 0) return;
    returnTo.current = null;
    goTo(index, "instant");
  });

  useEffect(() => {
    if (!undoId) return;
    const timer = setTimeout(commitHide, UNDO_MS);
    return () => clearTimeout(timer);
  }, [undoId, commitHide]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") commitHide();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      commitHide();
    };
  }, [commitHide]);

  useEffect(() => {
    if (photos.length === 0) onClose();
  }, [photos.length, onClose]);

  function hide(id: string) {
    commitHide();
    pendingHide.current = id;
    setFailed(false);
    setRemoved((ids) => [...ids, id]);
    setUndoId(id);
  }

  function undo() {
    if (!undoId) return;
    pendingHide.current = null;
    restore(undoId);
    setUndoId(null);
  }

  async function save(change: { hidden: false } | { isCover: true }) {
    if (!photo) return;
    setSaving(true);
    const ok = await onUpdate(photo.sourceId, change);
    setSaving(false);
    setFailed(!ok);
  }

  const dateAndPlace =
    photo && [photo.observedOn && formatPhotoDate(photo.observedOn), photo.location].filter(Boolean).join(" • ");

  return (
    <dialog
      ref={dialogRef}
      tabIndex={-1}
      aria-label={`${title} photos`}
      onClose={onClose}
      onClick={(e) => e.target === dialogRef.current && dialogRef.current.close()}
      onKeyDown={(e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        goTo(active + (e.key === "ArrowLeft" ? -1 : 1));
      }}
      className="m-auto w-[min(100vw-1rem,64rem)] max-w-none max-h-[calc(100dvh-1rem)] rounded-xl bg-surface text-charcoal p-0 outline-none backdrop:bg-black/70"
    >
      <div className="flex items-center justify-between gap-3 pl-3 sm:pl-4 pr-1 py-1">
        <h2 className="min-w-0 font-semibold">
          {title}
          {slides.length > 1 && (
            <span className="ml-2 text-sm font-normal text-slate whitespace-nowrap">
              {active + 1} of {slides.length}
            </span>
          )}
        </h2>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close"
          className="flex flex-shrink-0 items-center justify-center w-11 h-11 rounded-full text-slate hover:text-charcoal transition-colors cursor-pointer"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="w-6 h-6">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </div>

      {slides.length > 0 && (
        <>
          <CarouselTrack carousel={carousel}>
            {slides.map((p, i) => (
              <CarouselSlide key={p.sourceId}>
                <img
                  src={photoUrl(p.sourceId, 1200)}
                  srcSet={LARGE_SIZES.map((s) => `${photoUrl(p.sourceId, s)} ${s}w`).join(", ")}
                  sizes="(min-width: 1040px) 1024px, 100vw"
                  alt={p.commonName}
                  loading={Math.abs(i - active) <= 1 ? "eager" : "lazy"}
                  className="w-full h-[45dvh] sm:h-[min(65dvh,42rem)] object-contain bg-warm-white"
                />
              </CarouselSlide>
            ))}
          </CarouselTrack>
          {slides.length <= MAX_DOTS && <CarouselDots carousel={carousel} />}
        </>
      )}

      <div className="p-3 sm:px-4 text-sm">
        {photo && (
          <>
            {photo.commonName !== title && <p className="font-medium">{photo.commonName}</p>}
            {dateAndPlace && (
              <p className="min-h-12 sm:min-h-0 text-slate">
                {photo.checklistId ? (
                  <a
                    href={`https://ebird.org/checklist/${photo.checklistId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block py-1 text-forest hover:text-forest-light hover:underline underline-offset-2 transition-colors"
                  >
                    {dateAndPlace}
                  </a>
                ) : (
                  <span className="block py-1">{dateAndPlace}</span>
                )}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-x-2">
              <span>
                {photo.ratingCount > 0
                  ? `★ ${photo.averageRating?.toFixed(1)} (${photo.ratingCount} ${photo.ratingCount === 1 ? "rating" : "ratings"})`
                  : "Not rated yet"}
              </span>
              {!photo.hidden && slides.length > 1 && (
                <>
                  <Divider />
                  <button
                    type="button"
                    disabled={saving || photo.isCover}
                    onClick={() => save({ isCover: true })}
                    title={photo.isCover ? undefined : "Show this photo first for this species"}
                    className={textButtonClass}
                  >
                    {photo.isCover ? "Highlighted" : "Highlight"}
                  </button>
                </>
              )}
              <Divider />
              <button
                type="button"
                disabled={saving}
                onClick={() => (photo.hidden ? save({ hidden: false }) : hide(photo.sourceId))}
                className={textButtonClass}
              >
                {photo.hidden ? "Show again" : "Don\u2019t show"}
              </button>
            </div>
            <p className="pt-1 text-xs text-slate">
              <a
                href={photoPageUrl(photo.sourceId)}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-forest underline underline-offset-2"
              >
                {photoCredit(photo)} (ML{photo.sourceId})
              </a>
            </p>
          </>
        )}

        <div role="status">
          {(undoId || !photo) && (
            <p className="flex items-center justify-between gap-3 mt-2 px-3 py-1.5 rounded-lg bg-charcoal text-white">
              Photo hidden.
              {undoId && (
                <button type="button" onClick={undo} className="px-2 py-1 font-semibold text-golden cursor-pointer">
                  Undo
                </button>
              )}
            </p>
          )}
        </div>
        {failed && <p className="mt-2 text-red-600">Couldn&apos;t save that change. Please try again.</p>}
      </div>
    </dialog>
  );
}

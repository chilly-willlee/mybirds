"use client";

import { useCallback, useRef, useState } from "react";
import { CameraIcon, GemIcon, MediaIcon, NoteIcon } from "@/components/icons/card-icons";
import { useDismiss } from "@/hooks/use-dismiss";
import type { PhotoChecklist, ReasonTag } from "@/lib/scoring/types";
import { formatReasonTag } from "@/lib/scoring/rarity";

const captions: Record<ReasonTag["type"], string> = {
  lifer: "Lifer: not on your life list yet",
  notable: "Rare in this region",
  media: "Photos, audio or video on a recent checklist",
  "checklist-notes": "Observer left notes on a recent checklist",
};

function TagFace({ type, photoCount }: { type: ReasonTag["type"]; photoCount?: number }) {
  switch (type) {
    case "lifer":
      return (
        <span className="px-1.5 rounded-full border border-golden text-[11px] leading-[18px] font-semibold text-charcoal">
          Lifer
        </span>
      );
    case "notable":
      return <GemIcon />;
    case "media":
      return photoCount ? (
        <>
          <CameraIcon />
          <span className="ml-1 text-xs font-medium">{photoCount}</span>
        </>
      ) : (
        <MediaIcon />
      );
    case "checklist-notes":
      return <NoteIcon />;
  }
}

export function Tag({ reason, photos }: { reason: ReasonTag; photos?: PhotoChecklist }) {
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  const open = hovered || pinned;

  const close = useCallback(() => {
    setHovered(false);
    setPinned(false);
  }, []);
  useDismiss(ref, open, close);

  const caption = photos
    ? `${photos.count} ${photos.count === 1 ? "photo" : "photos"} from a recent sighting`
    : captions[reason.type];

  return (
    <span
      ref={ref}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setHovered(false)}
    >
      <button
        type="button"
        onClick={() => setPinned((p) => !p)}
        aria-expanded={open}
        aria-label={photos ? caption : formatReasonTag(reason)}
        className="inline-flex align-top items-center justify-center h-7 min-w-7 px-1 rounded text-slate hover:text-forest transition-colors cursor-pointer"
      >
        <TagFace type={reason.type} photoCount={photos?.count} />
      </button>
      {open && (
        <span className="absolute left-0 top-full z-20 w-max max-w-60 pt-0.5">
          <span role="status" className="block px-3 py-2 rounded-lg border border-border bg-surface shadow-lg text-xs text-charcoal">
            {caption}
            {photos && (
              <a
                href={`https://ebird.org/checklist/${photos.subId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block pt-1.5 pb-0.5 font-medium text-forest underline underline-offset-2"
              >
                View on eBird
              </a>
            )}
          </span>
        </span>
      )}
    </span>
  );
}

"use client";

import { useCallback, useRef, useState } from "react";
import { CommunityIcon } from "@/components/icons/card-icons";
import { useDismiss } from "@/hooks/use-dismiss";
import type { ExamplePhoto } from "@/lib/photos/types";

export function ExampleBirdPhoto({ photo, name }: { photo: ExamplePhoto; name: string }) {
  const [failed, setFailed] = useState(false);
  const [showCredit, setShowCredit] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const closeCredit = useCallback(() => setShowCredit(false), []);
  useDismiss(ref, showCredit, closeCredit);

  if (failed) return null;

  return (
    <div ref={ref} className="relative w-24 h-24">
      <a href={photo.pageUrl} target="_blank" rel="noopener noreferrer">
        <img
          src={photo.imageUrl}
          alt={name}
          loading="lazy"
          className="w-24 h-24 object-cover rounded-lg border border-border bg-warm-white"
          onError={() => setFailed(true)}
        />
      </a>
      <button
        type="button"
        onClick={() => setShowCredit((s) => !s)}
        aria-expanded={showCredit}
        aria-label="Community photo: show credit"
        title="Community photo"
        className="absolute bottom-0 left-0 flex items-end w-11 h-11 p-1 cursor-pointer"
      >
        <span className="flex items-center justify-center w-6 h-6 rounded-full bg-black/65 text-white">
          <CommunityIcon className="w-3.5 h-3.5" />
        </span>
      </button>
      {showCredit && (
        <div className="absolute right-0 top-full z-20 mt-1 w-56 p-3 rounded-lg border border-border bg-surface shadow-lg text-xs text-slate break-words">
          Community photo ©{" "}
          <a href={photo.pageUrl} target="_blank" rel="noopener noreferrer" className="text-forest underline underline-offset-2">
            {photo.photographer}
          </a>
          , iNaturalist,{" "}
          <a href={photo.license.url} target="_blank" rel="noopener noreferrer" className="text-forest underline underline-offset-2">
            {photo.license.name}
          </a>
        </div>
      )}
    </div>
  );
}

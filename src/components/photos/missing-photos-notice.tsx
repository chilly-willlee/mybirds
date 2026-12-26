"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { formatPhotoDate, photoUrl } from "@/lib/photos/photos";
import type { UserPhoto } from "@/lib/photos/types";

interface MissingPhotosNoticeProps {
  photos: UserPhoto[];
  onShowAgain: (sourceId: string) => Promise<unknown>;
  onDismiss: () => Promise<void>;
}

export function MissingPhotosNotice({ photos, onShowAgain, onDismiss }: MissingPhotosNoticeProps) {
  const [saving, setSaving] = useState(false);
  if (photos.length === 0) return null;

  async function save(task: () => Promise<unknown>) {
    setSaving(true);
    await task();
    setSaving(false);
  }

  const sorted = [...photos].sort((a, b) => a.commonName.localeCompare(b.commonName));

  return (
    <section
      aria-label="Photos no longer on eBird"
      className="rounded-xl border border-golden bg-golden/10 p-4 space-y-3 text-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <div role="status">
          <p className="font-semibold">
            {photos.length === 1
              ? "1 photo no longer on eBird was hidden"
              : `${photos.length} photos no longer on eBird were hidden`}
          </p>
          <p className="text-slate">
            {photos.length === 1 ? "It wasn\u2019t" : "They weren\u2019t"} in your latest photo export.
          </p>
        </div>
        <Button variant="secondary" size="sm" disabled={saving} onClick={() => save(onDismiss)}>
          Dismiss
        </Button>
      </div>
      <ul className="max-h-80 overflow-y-auto divide-y divide-border">
        {sorted.map((photo) => (
          <li key={photo.sourceId} className="flex items-center gap-3 py-2">
            <span className="flex-shrink-0 w-12 h-12 rounded-lg overflow-hidden border border-border bg-warm-white">
              <img
                src={photoUrl(photo.sourceId, 320)}
                alt=""
                loading="lazy"
                onError={(e) => { e.currentTarget.style.visibility = "hidden"; }}
                className="w-full h-full object-cover"
              />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block font-medium leading-snug">{photo.commonName}</span>
              <span className="block text-slate">
                {[formatPhotoDate(photo.observedOn), `ML${photo.sourceId}`].filter(Boolean).join(" · ")}
              </span>
            </span>
            <button
              type="button"
              disabled={saving}
              onClick={() => save(() => onShowAgain(photo.sourceId))}
              aria-label={`Show ${photo.commonName} photo ML${photo.sourceId} again`}
              className="flex-shrink-0 py-1 text-forest hover:text-forest-light hover:underline underline-offset-2 transition-colors cursor-pointer disabled:text-slate disabled:no-underline disabled:cursor-default"
            >
              Show again
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

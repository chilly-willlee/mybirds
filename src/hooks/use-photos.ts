"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { groupPhotos } from "@/lib/photos/photos";
import type { UserPhoto } from "@/lib/photos/types";

export function usePhotos(initialPhotos?: UserPhoto[]) {
  const [photos, setPhotos] = useState<UserPhoto[]>(initialPhotos ?? []);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const res = await fetch("/api/photos");
      if (!res.ok) throw new Error();
      setPhotos((await res.json()).photos);
      setError(null);
    } catch {
      setError("Couldn't load your photos. Please try again.");
    }
  }, []);

  const hasInitialPhotos = initialPhotos !== undefined;
  useEffect(() => {
    if (!hasInitialPhotos) reload();
  }, [hasInitialPhotos, reload]);

  const update = useCallback(
    async (sourceId: string, change: { hidden: boolean } | { isCover: true }) => {
      try {
        const res = await fetch(`/api/photos/${sourceId}`, {
          method: "PATCH",
          keepalive: true,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(change),
        });
        if (!res.ok) throw new Error();
        await reload();
        return true;
      } catch {
        setError("Couldn't save that change. Please try again.");
        return false;
      }
    },
    [reload],
  );

  const dismissMissing = useCallback(async () => {
    try {
      const res = await fetch("/api/photos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "dismiss-missing" }),
      });
      if (!res.ok) throw new Error();
      await reload();
    } catch {
      setError("Couldn't save that change. Please try again.");
    }
  }, [reload]);

  const groups = useMemo(() => groupPhotos(photos), [photos]);
  return { photos, groups, error, reload, update, dismissMissing };
}

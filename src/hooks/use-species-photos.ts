"use client";

import { useEffect, useRef, useState } from "react";
import type { SpeciesPhoto } from "@/lib/photos/types";

const CHUNK_SIZE = 20;

export function useSpeciesPhotos(sciNames: string[]): Record<string, SpeciesPhoto> {
  const [photos, setPhotos] = useState<Record<string, SpeciesPhoto>>({});
  const requested = useRef(new Set<string>());
  const key = sciNames.join("|");

  useEffect(() => {
    const missing = key.split("|").filter((name) => name && !requested.current.has(name));
    missing.forEach((name) => requested.current.add(name));

    for (let i = 0; i < missing.length; i += CHUNK_SIZE) {
      const names = missing.slice(i, i + CHUNK_SIZE);
      fetch(`/api/birds/photos?${new URLSearchParams({ species: names.join("|") })}`)
        .then((r) => {
          if (!r.ok) throw new Error();
          return r.json();
        })
        .then((data) => setPhotos((current) => ({ ...current, ...data.photos })))
        .catch(() => names.forEach((name) => requested.current.delete(name)));
    }
  }, [key]);

  return photos;
}

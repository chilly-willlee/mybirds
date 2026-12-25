"use client";

import { useState } from "react";
import { useLocation } from "@/contexts/location-context";
import { Card } from "@/components/ui/card";
import { Tag } from "@/components/ui/tag";
import type { ScoredObservation } from "@/lib/scoring/types";
import { OwnBirdPhoto } from "./own-bird-photo";
import { ExampleBirdPhoto } from "./example-bird-photo";
import { CameraIcon, LastSeenIcon } from "@/components/icons/card-icons";
import type { SpeciesPhoto } from "@/lib/photos/types";
import { fetchJson } from "@/lib/fetch-json";
import { formatCompactAge } from "@/lib/relative-time";

const linkClass = "text-forest hover:text-forest-light hover:underline hover:underline-offset-2 transition-colors";

function SightingText({ obsDt, locName, distanceMi }: { obsDt: string; locName: string; distanceMi: number }) {
  return (
    <>
      <span className="whitespace-nowrap">{formatCompactAge(obsDt)}</span> • {locName}{" "}
      <span className="whitespace-nowrap">({distanceMi} mi)</span>
    </>
  );
}

interface SpeciesDetail {
  sightingCount: number;
  checklists: { subId: string; locName: string; obsDt: string; distanceMiles: number; photoCount: number }[];
}

interface BirdCardProps {
  bird: ScoredObservation;
  back?: number;
  photo?: SpeciesPhoto;
}

export function BirdCard({ bird, back = 3, photo }: BirdCardProps) {
  const { lat, lng, radiusMiles } = useLocation();
  const [showDetail, setShowDetail] = useState(false);
  const [detail, setDetail] = useState<SpeciesDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("Unable to load sightings.");

  const newest = detail?.checklists[0];
  const latest = newest && newest.obsDt > bird.obsDt
    ? { obsDt: newest.obsDt, distanceMi: newest.distanceMiles, locName: newest.locName, subId: newest.subId }
    : { obsDt: bird.obsDt, distanceMi: Math.round(bird.distanceMiles), locName: bird.locName, subId: bird.subId ?? bird.allSubIds[0] };

  const knownCount = detail?.sightingCount ?? bird.allSubIds.length;
  const sightingsLabel = detail
    ? `${knownCount} ${knownCount === 1 ? "sighting" : "sightings"}`
    : knownCount > 0
      ? `${knownCount}+ sightings`
      : "Sightings";

  const lastSeen = (
    <>
      <LastSeenIcon className="w-[18px] h-[18px] mr-1 align-[-4px]" />
      <span className="sr-only">Last seen </span>
      <SightingText {...latest} />
    </>
  );

  function handleShowDetails() {
    if (showDetail) {
      setShowDetail(false);
      return;
    }
    setShowDetail(true);
    if (!detail && lat !== null && lng !== null) {
      setDetailLoading(true);
      fetchJson<SpeciesDetail>(
        `/api/birds/species/${bird.speciesCode}?lat=${lat}&lng=${lng}&radiusMiles=${radiusMiles}&back=${back}&subIds=${bird.allSubIds.join(",")}`,
        "Unable to load sightings.",
      )
        .then((data) => setDetail(data))
        .catch((e: Error) => setDetailError(e.message))
        .finally(() => setDetailLoading(false));
    }
  }

  return (
    <Card className="flow-root">
      {photo && (
        <div className="float-right ml-3 mb-1">
          {photo.source === "own" ? (
            <OwnBirdPhoto photos={photo.photos} />
          ) : (
            <ExampleBirdPhoto photo={photo} name={bird.comName} />
          )}
        </div>
      )}

      <p className="text-base font-semibold leading-snug">
        <a href={`https://ebird.org/species/${bird.speciesCode}`} target="_blank" rel="noopener noreferrer" className={linkClass}>
          {bird.comName}
        </a>{" "}
        <span className="font-normal text-sm italic text-slate">({bird.sciName})</span>
      </p>

      {bird.reasons.length > 0 && (
        <div className="relative -ml-1">
          {bird.reasons.map((reason) => (
            <Tag key={reason.type} reason={reason} photos={reason.type === "media" ? bird.photoChecklist : undefined} />
          ))}
        </div>
      )}

      <p className="text-sm text-slate break-words">
        {latest.subId ? (
          <a
            href={`https://ebird.org/checklist/${latest.subId}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`block py-1 ${linkClass}`}
          >
            {lastSeen}
          </a>
        ) : (
          <span className="block py-1">{lastSeen}</span>
        )}
      </p>

      <button
        type="button"
        onClick={handleShowDetails}
        aria-expanded={showDetail}
        className="block py-1 text-sm text-forest hover:text-forest-light font-medium transition-colors cursor-pointer"
      >
        <svg viewBox="0 0 10 10" fill="currentColor" aria-hidden="true" className="inline-block w-[18px] h-2.5 mr-1">
          <path d={showDetail ? "M0 1.5h10L5 9z" : "M1.5 0v10L9 5z"} />
        </svg>
        {sightingsLabel}
      </button>

      {showDetail && (
        <div className="text-sm text-slate break-words">
          {detailLoading ? (
            <div className="space-y-2 py-1 animate-pulse">
              <div className="h-3 bg-gray-200 rounded w-2/3" />
              <div className="h-3 bg-gray-200 rounded w-1/2" />
            </div>
          ) : detail ? (
            detail.checklists.map((cl) => (
              <a
                key={cl.subId}
                href={`https://ebird.org/checklist/${cl.subId}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`block py-1 pl-[22px] ${linkClass}`}
              >
                <SightingText obsDt={cl.obsDt} locName={cl.locName} distanceMi={cl.distanceMiles} />
                {cl.photoCount > 0 && (
                  <span className="whitespace-nowrap">
                    {" • "}
                    <CameraIcon className="w-3.5 h-3.5 align-[-2px]" /> {cl.photoCount}
                    <span className="sr-only"> {cl.photoCount === 1 ? "photo" : "photos"}</span>
                  </span>
                )}
              </a>
            ))
          ) : (
            <p className="py-1">{detailError}</p>
          )}
        </div>
      )}
    </Card>
  );
}

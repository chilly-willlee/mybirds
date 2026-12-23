"use client";

import { useState, useEffect } from "react";
import { useLocation } from "@/contexts/location-context";
import { Card } from "@/components/ui/card";
import { Tag } from "@/components/ui/tag";
import type { ScoredObservation } from "@/lib/scoring/types";
import { fetchJson } from "@/lib/fetch-json";

function formatRelativeDate(dateStr: string): string {
  const date = new Date(dateStr.includes(" ") ? dateStr.replace(" ", "T") : dateStr);
  const now = new Date();
  const diffHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));

  if (diffHours < 1) return "Just now";
  if (diffHours < 24) return `${diffHours} ${diffHours === 1 ? "hour" : "hours"} ago`;

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const obsDay = new Date(dateStr.slice(0, 10) + "T00:00:00");
  const diffDays = Math.round((today.getTime() - obsDay.getTime()) / 86400000);

  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatLastSeen(dateStr: string): string {
  const text = formatRelativeDate(dateStr);
  return text === "Just now" || text === "Yesterday" ? text.toLowerCase() : text;
}

function BirdPhotos({ subIds, speciesCode }: { subIds: string[]; speciesCode: string }) {
  const [photos, setPhotos] = useState<{ url: string; checklistUrl: string }[]>([]);
  const subIdsKey = subIds.slice(0, 5).join(",");

  useEffect(() => {
    if (!subIdsKey) return;
    fetch(`/api/birds/photos?subIds=${subIdsKey}&speciesCode=${speciesCode}`)
      .then((r) => r.ok ? r.json() : { photos: [] })
      .then((data) => setPhotos(data.photos ?? []));
  }, [subIdsKey, speciesCode]);

  if (photos.length === 0) return null;

  return (
    <div className="flex gap-2">
      {photos.map((photo, i) => (
        <a key={i} href={photo.checklistUrl} target="_blank" rel="noopener noreferrer">
          <img
            src={photo.url}
            alt=""
            className="w-20 h-20 object-cover rounded-lg border border-gray-100"
            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
          />
        </a>
      ))}
    </div>
  );
}

interface SpeciesDetail {
  sightingCount: number;
  checklists: { subId: string; locName: string; obsDt: string; distanceMiles: number; photoCount: number }[];
}

interface BirdCardProps {
  bird: ScoredObservation;
  back?: number;
}

export function BirdCard({ bird, back = 3 }: BirdCardProps) {
  const { lat, lng, radiusMiles } = useLocation();
  const [showDetail, setShowDetail] = useState(false);
  const [detail, setDetail] = useState<SpeciesDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("Unable to load sightings.");

  const newest = detail?.checklists[0];
  const latest = newest && newest.obsDt > bird.obsDt
    ? { obsDt: newest.obsDt, distanceMi: newest.distanceMiles, locName: newest.locName, subId: newest.subId }
    : { obsDt: bird.obsDt, distanceMi: Math.round(bird.distanceMiles), locName: bird.locName, subId: bird.subId ?? bird.allSubIds[0] };

  const primarySubId = bird.subId ?? bird.allSubIds[0];
  const fillSubIds = bird.allSubIds.filter((id) => id !== primarySubId);
  const photoSubIds = primarySubId ? [primarySubId, ...fillSubIds] : fillSubIds;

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
    <Card>
      <div className="space-y-1.5">
        {/* Line 1: Common name (Scientific name) */}
        <p className="text-base font-semibold leading-snug">
          <a
            href={`https://ebird.org/species/${bird.speciesCode}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-forest hover:text-forest-light hover:underline hover:underline-offset-2 transition-colors"
          >
            {bird.comName}
          </a>
          {" "}
          <span className="font-normal text-sm italic text-slate">({bird.sciName})</span>
        </p>

        {/* Line 2: Reason tags */}
        {bird.reasons.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {bird.reasons.map((reason, i) => (
              <Tag key={i} reason={reason} />
            ))}
          </div>
        )}

        {/* Line 3: Photos */}
        <BirdPhotos subIds={photoSubIds} speciesCode={bird.speciesCode} />

        {/* Line 4: Stats */}
        <p className="flex text-sm text-slate min-w-0">
          <span className="flex-shrink-0 whitespace-nowrap">Last seen {formatLastSeen(latest.obsDt)}, {latest.distanceMi} mi away ·</span>
          <span className="truncate ml-1">{latest.locName}</span>
        </p>

        {/* Checklist link */}
        {latest.subId && (
          <a
            href={`https://ebird.org/checklist/${latest.subId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="block text-sm text-forest hover:text-forest-light hover:underline hover:underline-offset-2 font-medium transition-colors"
          >
            View checklist
          </a>
        )}

        {/* Show recent sightings toggle */}
        <button
          onClick={handleShowDetails}
          className="block text-sm text-forest hover:text-forest-light font-medium transition-colors"
        >
          {showDetail ? "Hide" : "Show recent sightings"}
        </button>

        {/* Inline detail section */}
        {showDetail && (
          <div className="pt-1 border-t border-gray-100 space-y-2">
            {detailLoading ? (
              <div className="space-y-2 animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-1/3" />
                <div className="h-3 bg-gray-200 rounded w-2/3" />
                <div className="h-3 bg-gray-200 rounded w-1/2" />
              </div>
            ) : detail ? (
              <>
                <p className="text-sm text-slate">
                  {detail.sightingCount === 1
                    ? "1 sighting nearby"
                    : `${detail.sightingCount} sightings nearby`}
                  {" "}in the last {back} {back === 1 ? "day" : "days"}
                </p>

                {detail.checklists.length > 0 && (
                  <div className="space-y-1">
                    {detail.checklists.map((cl) => (
                      <p key={cl.subId} className="text-sm text-slate flex items-center min-w-0 gap-1.5">
                        <span className="flex-shrink-0 whitespace-nowrap">{formatRelativeDate(cl.obsDt)} · {cl.distanceMiles} mi · </span>
                        <a
                          href={`https://ebird.org/checklist/${cl.subId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="truncate text-forest hover:text-forest-light hover:underline hover:underline-offset-2 font-medium transition-colors"
                        >
                          {cl.locName}
                        </a>
                        {cl.photoCount > 0 && (
                          <>
                            {" · "}
                            <a
                              href={`https://ebird.org/checklist/${cl.subId}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-0.5 text-slate hover:text-forest transition-colors"
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width="13"
                                height="13"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                                <circle cx="12" cy="13" r="4" />
                              </svg>
                              <span>({cl.photoCount})</span>
                            </a>
                          </>
                        )}
                      </p>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <p className="text-sm text-slate">{detailError}</p>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}

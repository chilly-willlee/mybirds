"use client";

import { useState, useEffect, type ComponentProps } from "react";
import { useLocation } from "@/contexts/location-context";
import { useGeolocation } from "@/hooks/use-geolocation";
import { BirdCard } from "./bird-card";
import { LocateIcon, SearchIcon } from "@/components/icons/card-icons";
import type { ScoredObservation } from "@/lib/scoring/types";
import { useSpeciesPhotos } from "@/hooks/use-species-photos";
import { fetchJson } from "@/lib/fetch-json";

type SortOption = "score" | "distance" | "date" | "alpha";

const PAGE_SIZE = 20;
const RADIUS_OPTIONS = [1, 2, 3, 5, 10, 15, 20, 25];

const controlClass =
  "h-10 text-base md:h-9 md:text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-forest/20";
const iconButtonClass =
  "flex flex-shrink-0 items-center justify-center w-10 h-10 md:w-9 md:h-9 rounded-lg border border-forest text-forest hover:bg-forest/5 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:animate-pulse";

const ignorePasswordManagers = {
  "data-1p-ignore": "true",
  "data-bwignore": "true",
  "data-lpignore": "true",
  "data-form-type": "other",
};

function FilterSelect({ children, ...props }: ComponentProps<"select">) {
  return (
    <div className="relative flex-auto min-w-0">
      <select {...props} className={`${controlClass} appearance-none w-full pl-2 pr-6 max-[359px]:pr-[22px] cursor-pointer`}>
        {children}
      </select>
      <svg
        viewBox="0 0 10 6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-2.5 h-1.5 text-slate"
      >
        <path d="m1 1 4 4 4-4" />
      </svg>
    </div>
  );
}

export function LandingBirds() {
  const { lat, lng, zip, radiusMiles, setLocation, setRadius } = useLocation();
  const geo = useGeolocation();
  const [birds, setBirds] = useState<ScoredObservation[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState<SortOption>("score");
  const [back, setBack] = useState(3);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [zipCode, setZipCode] = useState("");
  const [zipLoading, setZipLoading] = useState(false);
  const [zipError, setZipError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [activeSearch, setActiveSearch] = useState("");

  useEffect(() => {
    if (geo.fixCount > 0 && geo.lat !== null && geo.lng !== null) {
      setLocation(geo.lat, geo.lng);
    }
  }, [geo.fixCount]);

  useEffect(() => {
    setZipCode(zip ?? "");
    setZipError(null);
  }, [zip]);

  useEffect(() => {
    if (lat === null || lng === null) return;

    setLoading(true);
    setError(null);
    setVisibleCount(PAGE_SIZE);

    const params = new URLSearchParams({
      lat: String(lat),
      lng: String(lng),
      radiusMiles: String(radiusMiles),
      back: String(back),
    });
    if (activeSearch) params.set("search", activeSearch);

    fetchJson<ScoredObservation[]>(`/api/birds/scored?${params}`)
      .then((data) => setBirds(data))
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [lat, lng, radiusMiles, back, activeSearch]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nextZip = zipCode.trim();
    const keepLocation = lat !== null && lng !== null && (nextZip === "" || nextZip === zip);

    if (keepLocation) {
      setZipCode(zip ?? "");
    } else {
      if (!/^\d{5}$/.test(nextZip)) {
        setZipError("Enter a valid 5-digit ZIP code");
        return;
      }
      setZipLoading(true);
      setZipError(null);
      try {
        const res = await fetch(`/api/geocode?zip=${nextZip}`);
        const data = await res.json();
        if (!res.ok) {
          setZipError(data.error ?? "ZIP code not found");
          return;
        }
        setLocation(data.lat, data.lng, nextZip);
      } catch {
        setZipError("Lookup failed. Please try again.");
        return;
      } finally {
        setZipLoading(false);
      }
    }

    setActiveSearch(search.trim());
    setVisibleCount(PAGE_SIZE);
  }

  const sorted = [...birds].sort((a, b) => {
    switch (sort) {
      case "distance": return a.distanceMiles - b.distanceMiles;
      case "date": return b.obsDt.localeCompare(a.obsDt);
      case "alpha": return a.comName.localeCompare(b.comName);
      default: return b.score - a.score;
    }
  });

  const radiusOptions = RADIUS_OPTIONS.includes(radiusMiles)
    ? RADIUS_OPTIONS
    : [...RADIUS_OPTIONS, radiusMiles].sort((a, b) => a - b);

  const visible = sorted.slice(0, visibleCount);
  const speciesPhotos = useSpeciesPhotos(visible.map((b) => b.sciName));

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="space-y-2">
        <div className="flex flex-wrap md:flex-nowrap gap-2">
          <div className="flex gap-2 w-full md:w-auto md:flex-1 min-w-0">
            <button
              type="button"
              onClick={geo.requestLocation}
              disabled={geo.loading}
              aria-label="Use my location"
              title="Use my location"
              className={iconButtonClass}
            >
              <LocateIcon className="w-[18px] h-[18px]" />
            </button>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="postal-code"
              {...ignorePasswordManagers}
              value={zipCode}
              onChange={(e) => { setZipCode(e.target.value); setZipError(null); }}
              className={`${controlClass} flex-shrink-0 w-[72px] px-2`}
              placeholder="ZIP"
              aria-label="ZIP code"
              maxLength={5}
            />
            <input
              type="text"
              enterKeyHint="search"
              {...ignorePasswordManagers}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Species"
              aria-label="Search species"
              className={`${controlClass} flex-1 min-w-0 px-3`}
            />
            <button type="submit" disabled={zipLoading} aria-label="Search" title="Search" className={iconButtonClass}>
              <SearchIcon className="w-[18px] h-[18px]" />
            </button>
          </div>
          <div className="flex gap-2 max-[359px]:gap-1 w-full md:w-auto">
            <FilterSelect
              value={radiusMiles}
              onChange={(e) => setRadius(Number(e.target.value))}
              aria-label="Search radius"
            >
              {radiusOptions.map((miles) => (
                <option key={miles} value={miles}>{miles} mi</option>
              ))}
            </FilterSelect>
            <FilterSelect
              value={back}
              onChange={(e) => { setBack(Number(e.target.value)); setVisibleCount(PAGE_SIZE); }}
              aria-label="Seen within"
            >
              <option value={1}>1 day</option>
              <option value={3}>3 days</option>
              <option value={7}>7 days</option>
            </FilterSelect>
            <FilterSelect
              value={sort}
              onChange={(e) => setSort(e.target.value as SortOption)}
              aria-label="Sort by"
            >
              <option value="score">Best match</option>
              <option value="distance">Nearest</option>
              <option value="date">Most recent</option>
              <option value="alpha">A → Z</option>
            </FilterSelect>
          </div>
        </div>
        {geo.error && <p className="text-sm text-red-600">{geo.error}</p>}
        {zipError && <p className="text-sm text-red-600">{zipError}</p>}
      </form>

      {lat === null || lng === null ? (
        <p className="text-center text-slate py-8">Use the controls above to set your location</p>
      ) : (
        <>
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-surface rounded-lg border border-gray-100 p-4 animate-pulse">
                  <div className="h-5 bg-gray-200 rounded w-1/3 mb-2" />
                  <div className="h-4 bg-gray-200 rounded w-1/4 mb-3" />
                  <div className="h-3 bg-gray-200 rounded w-2/3" />
                </div>
              ))}
            </div>
          ) : error ? (
            <p className="text-center text-red-600 py-8">{error}</p>
          ) : sorted.length === 0 ? (
            <p className="text-center text-slate py-8">
              {activeSearch
                ? `No species matching "${activeSearch}" found nearby.`
                : `No notable birds found nearby in the last ${back} days. Try expanding your search radius!`}
            </p>
          ) : (
            <div className="space-y-3">
              {visible.map((bird) => (
                <BirdCard key={bird.speciesCode} bird={bird} back={back} photo={speciesPhotos[bird.sciName]} />
              ))}
              {visibleCount < sorted.length && (
                <button
                  onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  className="w-full py-2 text-sm text-forest hover:text-forest-light font-medium transition-colors"
                >
                  Show more ({sorted.length - visibleCount} remaining)
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

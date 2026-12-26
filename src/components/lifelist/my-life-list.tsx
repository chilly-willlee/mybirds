"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MissingPhotosNotice } from "@/components/photos/missing-photos-notice";
import { PhotoCover } from "@/components/photos/photo-cover";
import { PhotoGallery } from "@/components/photos/photo-gallery";
import { PhotoImport } from "@/components/photos/photo-import";
import { PhotoSection } from "@/components/photos/photo-section";
import { usePhotos } from "@/hooks/use-photos";
import { findGroup } from "@/lib/photos/photos";
import type { PhotoGroup } from "@/lib/photos/types";
import type { LifeListEntry } from "@/lib/lifelist/types";

type DateMode = "first" | "last";
type SortOption = "newest" | "oldest" | "alpha-asc" | "alpha-desc" | "taxonomic";
type UploadType = "first-seen" | "last-seen";

interface ImportStatus {
  firstSeen: { speciesCount: number; importedAt: string } | null;
  lastSeen: { speciesCount: number; importedAt: string } | null;
}

function getApiSort(sort: SortOption, dateMode: DateMode): string {
  if (sort === "newest") return dateMode === "last" ? "last-date-desc" : "date-desc";
  if (sort === "oldest") return dateMode === "last" ? "last-date-asc" : "date-asc";
  return sort;
}

function formatDate(raw: string | null | undefined): string {
  if (!raw) return "—";
  return new Date(raw).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function ObsLink({ checklistId, date }: { checklistId: string; date: string }) {
  return (
    <a
      href={`https://ebird.org/checklist/${checklistId}`}
      target="_blank"
      rel="noopener noreferrer"
      className="text-forest hover:text-forest-light hover:underline hover:underline-offset-2 transition-colors"
    >
      {date || "—"}
    </a>
  );
}

function LocationLink({ locationId, location }: { locationId?: string; location: string }) {
  if (!locationId) return <span>{location || "—"}</span>;
  return (
    <a
      href={`https://ebird.org/lifelist?r=${locationId}&time=life`}
      target="_blank"
      rel="noopener noreferrer"
      className="text-forest hover:text-forest-light hover:underline hover:underline-offset-2 transition-colors"
    >
      {location || "—"}
    </a>
  );
}

export function MyLifeList() {
  const [species, setSpecies] = useState<LifeListEntry[]>([]);
  const [allSpecies, setAllSpecies] = useState<LifeListEntry[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [importStatus, setImportStatus] = useState<ImportStatus>({ firstSeen: null, lastSeen: null });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortOption>("newest");
  const [dateMode, setDateMode] = useState<DateMode>("first");

  const { photos, groups, error: photoError, reload: reloadPhotos, update: updatePhoto, dismissMissing } = usePhotos();
  const [gallery, setGallery] = useState<{ key: string } | null>(null);
  const closeGallery = useCallback(() => setGallery(null), []);

  const hiddenGroup: PhotoGroup = { key: "hidden", commonName: "Hidden photos", photos: groups.hidden };
  const activeGroup =
    gallery &&
    (gallery.key === "hidden"
      ? hiddenGroup
      : findGroup(groups, gallery.key));

  const query = search.toLowerCase();
  const matchesSearch = (g: PhotoGroup) =>
    g.key.toLowerCase().includes(query) || g.commonName.toLowerCase().includes(query);
  const unmatched = groups.unmatched.filter(matchesSearch);
  const other = groups.other.filter(matchesSearch);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const pendingUploadType = useRef<UploadType>("first-seen");
  const [uploadingType, setUploadingType] = useState<UploadType | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);

  const hasFirstSeen = !!importStatus.firstSeen;
  const hasLastSeen = !!importStatus.lastSeen;

  function fetchList(currentSort: SortOption, currentDateMode: DateMode, currentSearch: string) {
    setLoading(true);
    const apiSort = getApiSort(currentSort, currentDateMode);
    const params = new URLSearchParams({ sort: apiSort });
    if (currentSearch) params.set("search", currentSearch);

    fetch(`/api/lifelist?${params}`)
      .then((r) => r.json())
      .then((data) => {
        setSpecies(data.species ?? []);
        if (!currentSearch) setAllSpecies(data.species ?? []);
        setTotalCount(data.totalCount ?? 0);
        if (data.importStatus) setImportStatus(data.importStatus);
      })
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    fetchList(sort, dateMode, search);
  }, [sort, dateMode, search]);

  useEffect(() => {
    if (dateMode === "last" && !hasLastSeen) setDateMode("first");
  }, [hasLastSeen, dateMode]);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingType(pendingUploadType.current);
    setUploadStatus(null);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("type", pendingUploadType.current);

    try {
      const res = await fetch("/api/lifelist/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (res.ok) {
        const label = pendingUploadType.current === "first-seen" ? "First seen" : "Last seen";
        setUploadStatus(`${label}: imported ${data.speciesCount} species.`);
        fetchList(sort, dateMode, search);
      } else {
        setUploadStatus(`Error: ${data.error}`);
      }
    } catch {
      setUploadStatus("Upload failed. Please try again.");
    } finally {
      setUploadingType(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-3">
      {/* Row 1: species count */}
      <p className="text-sm font-semibold text-charcoal">{totalCount} species</p>

      {/* Row 2: upload controls */}
      <div className="flex flex-wrap gap-x-3 gap-y-2 items-center">
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          onChange={handleUpload}
          className="hidden"
        />
        <span className="text-sm text-slate">Upload CSV:</span>
        <Button
          onClick={() => { pendingUploadType.current = "first-seen"; fileInputRef.current?.click(); }}
          loading={uploadingType === "first-seen"}
          variant="secondary"
          size="sm"
        >
          First Seen
        </Button>
        <Button
          onClick={() => { pendingUploadType.current = "last-seen"; fileInputRef.current?.click(); }}
          loading={uploadingType === "last-seen"}
          variant="secondary"
          size="sm"
        >
          Last Seen
        </Button>
        <a
          href="https://ebird.org/lifelist?time=life&r=world"
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm text-forest hover:text-forest-light transition-colors whitespace-nowrap"
        >
          Download CSV from eBird ↗
        </a>
      </div>

      <PhotoImport hasPhotos={photos.length > 0} species={allSpecies} onImported={reloadPhotos} />
      <MissingPhotosNotice
        photos={groups.hidden.filter((p) => p.missingState === "hidden")}
        onShowAgain={(sourceId) => updatePhoto(sourceId, { hidden: false })}
        onDismiss={dismissMissing}
      />
      {photoError && <p className="text-sm text-red-600">{photoError}</p>}

      {/* Import status line */}
      {(importStatus.firstSeen || importStatus.lastSeen) && (
        <p className="text-xs text-slate">
          {[
            importStatus.firstSeen && `First-seen list uploaded on ${formatDate(importStatus.firstSeen.importedAt)}`,
            importStatus.lastSeen && `Last-seen uploaded on ${formatDate(importStatus.lastSeen.importedAt)}`,
          ].filter(Boolean).join(" · ")}
        </p>
      )}

      {uploadStatus && (
        <p className={`text-sm ${uploadStatus.startsWith("Error") ? "text-red-600" : "text-forest"}`}>
          {uploadStatus}
        </p>
      )}

      {/* Row 3: search + sort + date toggle */}
      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          placeholder="Search species..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 min-w-32 px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-forest/20"
        />
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as SortOption)}
          className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg bg-white cursor-pointer"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="alpha-asc">A → Z</option>
          <option value="alpha-desc">Z → A</option>
          <option value="taxonomic">Taxonomic</option>
        </select>

        {/* Date mode toggle — always shown, Last seen greyed if not uploaded */}
        <div className="flex rounded-lg border border-gray-200 overflow-hidden text-sm">
          <button
            onClick={() => setDateMode("first")}
            disabled={!hasFirstSeen}
            title={!hasFirstSeen ? "Upload First Seen CSV to enable" : undefined}
            className={`px-3 py-1.5 font-medium transition-colors ${
              dateMode === "first"
                ? "bg-forest text-white"
                : !hasFirstSeen
                ? "bg-white text-gray-300 cursor-not-allowed"
                : "bg-white text-slate hover:text-charcoal"
            }`}
          >
            First seen
          </button>
          <button
            onClick={() => hasLastSeen && setDateMode("last")}
            disabled={!hasLastSeen}
            title={!hasLastSeen ? "Upload Last Seen CSV to enable" : undefined}
            className={`px-3 py-1.5 font-medium transition-colors border-l border-gray-200 ${
              dateMode === "last"
                ? "bg-forest text-white"
                : !hasLastSeen
                ? "bg-white text-gray-300 cursor-not-allowed"
                : "bg-white text-slate hover:text-charcoal"
            }`}
          >
            Last seen
          </button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="bg-surface rounded-lg border border-gray-100 p-3 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-1/3 mb-1" />
              <div className="h-3 bg-gray-200 rounded w-1/4" />
            </div>
          ))}
        </div>
      ) : species.length === 0 ? (
        <Card className="text-center py-8">
          <p className="text-slate">
            {search ? "No species match your search." : "No life list imported yet. Upload your eBird CSV above."}
          </p>
        </Card>
      ) : (
        <div className="space-y-2">
          {species.map((s) => {
            const firstObs = s.firstObservation;
            const lastObs = s.lastObservation;
            const photoGroup = groups.bySpecies.get(s.scientificName);
            const obs =
              dateMode === "last"
                ? lastObs.date ? lastObs : firstObs
                : firstObs.date ? firstObs : lastObs;

            return (
              <Card key={s.scientificName} className="py-3 flex items-start gap-3">
                {photoGroup && (
                  <PhotoCover group={photoGroup} onOpen={() => setGallery({ key: photoGroup.key })} />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium leading-snug">
                      {s.speciesCode ? (
                        <a
                          href={`https://ebird.org/species/${s.speciesCode}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-forest hover:text-forest-light hover:underline hover:underline-offset-2 transition-colors"
                        >
                          {s.commonName}
                        </a>
                      ) : (
                        <span>{s.commonName}</span>
                      )}{" "}
                      <span className="font-normal text-sm italic text-slate">({s.scientificName})</span>
                    </p>

                    {s.speciesCode && s.observationCount > 0 && (
                      <a
                        href={`https://ebird.org/lifelist?r=world&time=life&spp=${s.speciesCode}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-shrink-0 text-xs text-slate hover:text-forest hover:underline hover:underline-offset-2 transition-colors whitespace-nowrap"
                      >
                        {s.observationCount === 1 ? "Seen 1 time" : `Seen ${s.observationCount} times`} ↗
                      </a>
                    )}
                  </div>

                  <p className="text-sm text-slate mt-0.5">
                    {obs.checklistId ? (
                      <ObsLink checklistId={obs.checklistId} date={formatDate(obs.date)} />
                    ) : (
                      formatDate(obs.date)
                    )}
                    {" · "}
                    <LocationLink locationId={obs.locationId} location={obs.location} />
                  </p>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {!loading && (
        <>
          <PhotoSection
            title="Not matched to your life list"
            description="Your life list may be out of date, or eBird may have renamed the species."
            groups={unmatched}
            onOpen={(g) => setGallery({ key: g.key })}
          />
          <PhotoSection
            title="Other"
            description="Hybrids and birds not identified to species."
            groups={other}
            onOpen={(g) => setGallery({ key: g.key })}
          />
        </>
      )}
      {groups.hidden.length > 0 && (
        <Button variant="secondary" size="sm" onClick={() => setGallery({ key: "hidden" })}>
          Hidden photos ({groups.hidden.length})
        </Button>
      )}

      {gallery && activeGroup && (
        <PhotoGallery
          key={gallery.key}
          title={activeGroup.commonName}
          photos={activeGroup.photos}
          onClose={closeGallery}
          onUpdate={updatePhoto}
        />
      )}
    </div>
  );
}

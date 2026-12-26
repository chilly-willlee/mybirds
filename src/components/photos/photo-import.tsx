"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { parsePhotoCsv } from "@/lib/photos/csv-parser";
import { parseCatalogNumber, photoUrl } from "@/lib/photos/photos";
import type { MissingPhotosResult, PhotoInput } from "@/lib/photos/types";
import type { LifeListEntry } from "@/lib/lifelist/types";

const CHUNK_SIZE = 1000;
const inputClass =
  "w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-forest/20";

async function postPhotos(body: unknown) {
  const res = await fetch("/api/photos", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error ?? "Import failed. Please try again.");
  }
  return res.json();
}

interface ExportedFile {
  sourceIds: string[];
  fileRows: number;
}

const hideMissing = (file: ExportedFile, confirmed: boolean): Promise<MissingPhotosResult> =>
  postPhotos({ type: "hide-missing", ...file, confirmed });

const countPhotos = (n: number) => `${n} ${n === 1 ? "photo" : "photos"}`;

function imageExists(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = url;
  });
}

interface PhotoImportProps {
  hasPhotos: boolean;
  species: LifeListEntry[];
  onImported: () => Promise<void>;
}

export function PhotoImport({ hasPhotos, species, onImported }: PhotoImportProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ text: string; error?: boolean } | null>(null);
  const [toConfirm, setToConfirm] = useState<(ExportedFile & { missing: number }) | null>(null);
  const [catalogNumber, setCatalogNumber] = useState("");
  const [speciesName, setSpeciesName] = useState("");
  const [photographer, setPhotographer] = useState("");

  async function run(task: () => Promise<string>) {
    setBusy(true);
    setStatus(null);
    try {
      const text = await task();
      await onImported();
      setStatus({ text });
    } catch (e) {
      setStatus({ text: e instanceof Error ? e.message : "Something went wrong.", error: true });
    } finally {
      setBusy(false);
    }
  }

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setToConfirm(null);
    run(async () => {
      const { photos, sourceIds, skippedRows } = parsePhotoCsv(await file.text());
      if (photos.length === 0) throw new Error("No photos found in that file.");
      for (let i = 0; i < photos.length; i += CHUNK_SIZE) {
        await postPhotos({ type: "import", photos: photos.slice(i, i + CHUNK_SIZE) });
      }
      const skipped = skippedRows > 0 ? ` Skipped ${skippedRows} other ${skippedRows === 1 ? "row" : "rows"}.` : "";
      const summary = `Imported ${countPhotos(photos.length)}.${skipped}`;

      const exported = { sourceIds, fileRows: photos.length + skippedRows };
      try {
        const { missing, needsConfirmation } = await hideMissing(exported, false);
        if (needsConfirmation) setToConfirm({ ...exported, missing });
      } catch {
        return `${summary} Couldn't check for photos deleted from eBird. Upload the file again to retry.`;
      }
      return summary;
    });
  }

  function handleConfirmHide() {
    if (!toConfirm) return;
    const { sourceIds, fileRows } = toConfirm;
    run(async () => {
      const { missing } = await hideMissing({ sourceIds, fileRows }, true);
      setToConfirm(null);
      return `Hid ${countPhotos(missing)}.`;
    });
  }

  function handleManual(e: React.FormEvent) {
    e.preventDefault();
    run(async () => {
      const sourceId = parseCatalogNumber(catalogNumber);
      if (!sourceId) throw new Error("Enter an ML number or a macaulaylibrary.org link.");
      const bird = species.find((s) => s.commonName.toLowerCase() === speciesName.trim().toLowerCase());
      if (!bird) throw new Error("Choose a species from your life list.");
      if (!(await imageExists(photoUrl(sourceId, 320)))) {
        throw new Error("Couldn't find a photo with that number.");
      }
      const photo: PhotoInput = {
        sourceId,
        commonName: bird.commonName,
        scientificName: bird.scientificName,
        parentScientificName: bird.scientificName,
        speciesCode: bird.speciesCode ?? null,
        isOther: false,
        averageRating: null,
        ratingCount: 0,
        observedOn: null,
        location: null,
        checklistId: null,
        photographer: photographer.trim(),
        width: null,
        height: null,
      };
      await postPhotos({ type: "manual", photo });
      setCatalogNumber("");
      setSpeciesName("");
      return "Photo added.";
    });
  }

  return (
    <div className="space-y-2">
      <Button variant="secondary" size="sm" aria-expanded={open} onClick={() => setOpen(!open)}>
        {hasPhotos ? "Refresh or add photos" : "Import photos"}
      </Button>

      {open && (
        <div className="rounded-xl border border-border bg-surface p-4 space-y-4 text-sm">
          <div className="space-y-2">
            <h2 className="font-semibold">Import from eBird</h2>
            <ol className="list-decimal pl-5 space-y-1 text-slate">
              <li>
                Open{" "}
                <a
                  href="https://media.ebird.org/catalog?mediaType=photo&birdOnly=true"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-forest underline underline-offset-2"
                >
                  eBird media search ↗
                </a>{" "}
                and sign in.
              </li>
              <li>Click &ldquo;My media&rdquo;, then &ldquo;Export&rdquo;.</li>
              <li>
                Upload the CSV here. Importing again updates your ratings and hides photos you deleted from
                eBird, so export all of your photos, not a filtered list.
              </li>
            </ol>
            <input ref={fileRef} type="file" accept=".csv" onChange={handleFile} className="hidden" />
            <Button size="sm" loading={busy} onClick={() => fileRef.current?.click()}>
              Upload photo CSV
            </Button>
          </div>

          {species.length > 0 && (
            <form onSubmit={handleManual} className="space-y-2 border-t border-border pt-4">
              <h2 className="font-semibold">Add one photo</h2>
              <div className="grid gap-2 sm:grid-cols-3">
                <label>
                  ML number or link
                  <input required value={catalogNumber} onChange={(e) => setCatalogNumber(e.target.value)} className={inputClass} />
                </label>
                <label>
                  Species
                  <input required list="photo-species" value={speciesName} onChange={(e) => setSpeciesName(e.target.value)} className={inputClass} />
                </label>
                <label>
                  Photographer
                  <input required maxLength={200} value={photographer} onChange={(e) => setPhotographer(e.target.value)} className={inputClass} />
                </label>
              </div>
              <datalist id="photo-species">
                {species.map((s) => <option key={s.scientificName} value={s.commonName} />)}
              </datalist>
              <Button type="submit" variant="secondary" size="sm" loading={busy}>Add photo</Button>
            </form>
          )}
        </div>
      )}

      {status && (
        <p role="status" className={`text-sm ${status.error ? "text-red-600" : "text-forest"}`}>{status.text}</p>
      )}

      {toConfirm && (
        <div role="alert" className="rounded-xl border border-golden bg-golden/10 p-4 space-y-3 text-sm">
          <p>
            <span className="font-semibold">
              {countPhotos(toConfirm.missing)} {toConfirm.missing === 1 ? "isn\u2019t" : "aren\u2019t"} in this file.
            </span>{" "}
            Hide {toConfirm.missing === 1 ? "it" : "them"} only if you deleted{" "}
            {toConfirm.missing === 1 ? "it" : "them"} from eBird. If the export was filtered or cut off at 10,000
            rows, choose Keep.
          </p>
          <div className="flex gap-2">
            <Button size="sm" loading={busy} onClick={handleConfirmHide}>
              Hide {countPhotos(toConfirm.missing)}
            </Button>
            <Button variant="secondary" size="sm" disabled={busy} onClick={() => setToConfirm(null)}>
              Keep
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

import Papa from "papaparse";
import { PhotoInputSchema } from "./types";
import type { PhotoInput, PhotoParseResult } from "./types";

const REQUIRED_HEADERS = [
  "ML Catalog Number",
  "Format",
  "Common Name",
  "Scientific Name",
  "Recordist",
  "Average Community Rating",
  "Number of Ratings",
];

const OTHER_CATEGORIES = new Set(["hybrid", "slash", "spuh"]);
const BINOMIAL = /^[A-Z][a-z-]+ [a-z-]+$/;

function toPositiveInt(raw: string | undefined): number | null {
  const n = parseInt(raw ?? "", 10);
  return n > 0 ? n : null;
}

const toSourceId = (row: Record<string, string>) =>
  (row["ML Catalog Number"]?.trim() ?? "").replace(/^ML/i, "");

function toPhoto(row: Record<string, string>): PhotoInput | null {
  const get = (key: string) => row[key]?.trim() ?? "";
  const scientificName = get("Scientific Name");
  const parentScientificName = get("Parent Species") || scientificName;
  const ratingCount = toPositiveInt(get("Number of Ratings")) ?? 0;
  const location = ["Locality", "County", "State", "Country"].map(get).filter(Boolean).join(", ");

  const result = PhotoInputSchema.safeParse({
    sourceId: toSourceId(row),
    commonName: get("Common Name"),
    scientificName,
    parentScientificName,
    speciesCode: get("eBird Species Code") || null,
    isOther:
      OTHER_CATEGORIES.has(get("Taxon Category").toLowerCase()) ||
      !BINOMIAL.test(parentScientificName),
    averageRating: ratingCount > 0 ? Number(get("Average Community Rating")) : null,
    ratingCount,
    observedOn: get("Date") || null,
    location: location || null,
    checklistId: get("eBird Checklist ID") || null,
    photographer: get("Recordist"),
    width: toPositiveInt(get("Original Image Width")),
    height: toPositiveInt(get("Original Image Height")),
  });
  return result.success ? result.data : null;
}

export function parsePhotoCsv(csvText: string): PhotoParseResult {
  const { data, meta } = Papa.parse<Record<string, string>>(csvText.replace(/^\uFEFF/, ""), {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  const headers = meta.fields ?? [];
  if (REQUIRED_HEADERS.some((h) => !headers.includes(h))) {
    throw new Error("This doesn't look like a Macaulay Library photo export.");
  }

  const photos = new Map<string, PhotoInput>();
  const sourceIds = new Set<string>();
  let skippedRows = 0;
  for (const row of data) {
    const sourceId = toSourceId(row);
    if (/^\d{1,15}$/.test(sourceId)) sourceIds.add(sourceId);
    const photo = row["Format"]?.trim() === "Photo" ? toPhoto(row) : null;
    if (photo) photos.set(photo.sourceId, photo);
    else skippedRows++;
  }

  return { photos: [...photos.values()], sourceIds: [...sourceIds], skippedRows };
}

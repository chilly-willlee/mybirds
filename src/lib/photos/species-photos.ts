import "server-only";
import { z } from "zod/v4";
import type { ExamplePhoto } from "./types";

const API = "https://api.inaturalist.org/v1/taxa";
const CACHE_SECONDS = 30 * 24 * 60 * 60;
const CONCURRENCY = 5;

const LICENSES: Record<string, { name: string; url: string }> = {
  cc0: { name: "CC0", url: "https://creativecommons.org/publicdomain/zero/1.0/" },
  "cc-by": { name: "CC BY", url: "https://creativecommons.org/licenses/by/4.0/" },
  "cc-by-sa": { name: "CC BY-SA", url: "https://creativecommons.org/licenses/by-sa/4.0/" },
  "cc-by-nc": { name: "CC BY-NC", url: "https://creativecommons.org/licenses/by-nc/4.0/" },
  "cc-by-nc-sa": { name: "CC BY-NC-SA", url: "https://creativecommons.org/licenses/by-nc-sa/4.0/" },
};

const PhotoSchema = z.object({
  id: z.number(),
  license_code: z.string().nullish(),
  attribution: z.string().nullish(),
  attribution_name: z.string().nullish(),
  medium_url: z.string().nullish(),
});

const TaxaSchema = z.object({
  results: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
      default_photo: PhotoSchema.nullish(),
      taxon_photos: z.array(z.object({ photo: PhotoSchema })).optional(),
    }),
  ),
});

export function toSpeciesName(sciName: string): string | null {
  if (/ x |\/| sp\.|\(/.test(sciName)) return null;
  return sciName.match(/^[A-Z][a-z-]+ [a-z-]+/)?.[0] ?? null;
}

function toSpeciesPhoto(photo: z.infer<typeof PhotoSchema> | null | undefined): ExamplePhoto | null {
  const license = LICENSES[photo?.license_code ?? ""];
  if (!photo?.medium_url || !license) return null;
  const photographer =
    photo.attribution_name ?? photo.attribution?.match(/^\(c\) (.+?), (?:some|no) rights/)?.[1];
  if (!photographer) return null;
  return {
    source: "inaturalist",
    imageUrl: photo.medium_url,
    pageUrl: `https://www.inaturalist.org/photos/${photo.id}`,
    photographer,
    license,
  };
}

async function fetchTaxa(url: string) {
  const res = await fetch(url, {
    headers: { "User-Agent": "MyBirds/1.0" },
    signal: AbortSignal.timeout(5000),
    next: { revalidate: CACHE_SECONDS },
  });
  if (!res.ok) throw new Error(`iNaturalist returned ${res.status}`);
  return TaxaSchema.parse(await res.json()).results;
}

async function findSpeciesPhoto(name: string): Promise<ExamplePhoto | null> {
  const params = new URLSearchParams({ q: name, rank: "species", is_active: "true", per_page: "5" });
  const taxon = (await fetchTaxa(`${API}?${params}`)).find((t) => t.name === name);
  if (!taxon) return null;

  const photo = toSpeciesPhoto(taxon.default_photo);
  if (photo) return photo;

  const [detail] = await fetchTaxa(`${API}/${taxon.id}`);
  for (const { photo: candidate } of detail?.taxon_photos ?? []) {
    const alternate = toSpeciesPhoto(candidate);
    if (alternate) return alternate;
  }
  return null;
}

export async function getSpeciesPhotos(names: string[]): Promise<Map<string, ExamplePhoto>> {
  const found = new Map<string, ExamplePhoto>();
  const queue = [...new Set(names)];

  async function worker() {
    while (queue.length) {
      const name = queue.shift() as string;
      try {
        const photo = await findSpeciesPhoto(name);
        if (photo) found.set(name, photo);
      } catch (e) {
        console.error(`Species photo lookup failed for ${name}`, e);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  return found;
}

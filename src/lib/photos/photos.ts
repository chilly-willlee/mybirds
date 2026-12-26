import type { PhotoGroup, UserPhoto } from "./types";

export type PhotoSize = 320 | 640 | 900 | 1200 | 1800 | 2400;

const HIGHLIGHT_MIN_RATING = 4;
const EXPORT_ROW_LIMIT = 10_000;
const CONFIRM_MIN_MISSING = 5;
const CONFIRM_MISSING_SHARE = 0.1;

export function needsHideConfirmation(missing: number, total: number, fileRows: number): boolean {
  if (missing === 0) return false;
  return (
    fileRows >= EXPORT_ROW_LIMIT ||
    (missing >= CONFIRM_MIN_MISSING && missing / total > CONFIRM_MISSING_SHARE)
  );
}

export function photoUrl(sourceId: string, size: PhotoSize): string {
  return `https://cdn.download.ams.birds.cornell.edu/api/v2/asset/${sourceId}/${size}`;
}

export function photoPageUrl(sourceId: string): string {
  return `https://macaulaylibrary.org/asset/${sourceId}`;
}

export function photoCredit(photo: Pick<UserPhoto, "commonName" | "photographer">): string {
  return `${photo.commonName} © ${photo.photographer}; Cornell Lab of Ornithology | Macaulay Library`;
}

export function parseCatalogNumber(input: string): string | null {
  const trimmed = input.trim();
  const match =
    trimmed.match(/^(?:ML)?(\d{1,15})$/i) ??
    trimmed.match(/^(?:https?:\/\/)?(?:www\.)?macaulaylibrary\.org\/(?:[a-z-]+\/)?asset\/(\d{1,15})(?:[/?#].*)?$/i);
  return match ? match[1] : null;
}

export function compareByRating(a: UserPhoto, b: UserPhoto): number {
  return (
    (b.averageRating ?? -1) - (a.averageRating ?? -1) ||
    b.ratingCount - a.ratingCount ||
    (b.observedOn ?? "").localeCompare(a.observedOn ?? "") ||
    Number(b.sourceId) - Number(a.sourceId)
  );
}

function comparePhotos(a: UserPhoto, b: UserPhoto): number {
  return Number(b.isCover) - Number(a.isCover) || compareByRating(a, b);
}

export interface GroupedPhotos {
  bySpecies: Map<string, PhotoGroup>;
  unmatched: PhotoGroup[];
  other: PhotoGroup[];
  hidden: UserPhoto[];
}

export function groupPhotos(photos: UserPhoto[]): GroupedPhotos {
  const groups = new Map<string, PhotoGroup>();
  const hidden: UserPhoto[] = [];

  for (const photo of photos) {
    if (photo.hidden) {
      hidden.push(photo);
      continue;
    }
    const key = photo.parentScientificName;
    const group = groups.get(key) ?? { key, commonName: photo.commonName, photos: [] };
    if (photo.scientificName === key) group.commonName = photo.commonName;
    group.photos.push(photo);
    groups.set(key, group);
  }

  const result: GroupedPhotos = { bySpecies: new Map(), unmatched: [], other: [], hidden };
  for (const group of groups.values()) {
    group.photos.sort(comparePhotos);
    if (group.photos[0].isOther) result.other.push(group);
    else if (group.photos[0].onLifeList) result.bySpecies.set(group.key, group);
    else result.unmatched.push(group);
  }
  const byName = (a: PhotoGroup, b: PhotoGroup) => a.commonName.localeCompare(b.commonName);
  result.unmatched.sort(byName);
  result.other.sort(byName);
  return result;
}

export function findGroup(groups: GroupedPhotos, key: string): PhotoGroup | undefined {
  return (
    groups.bySpecies.get(key) ?? [...groups.unmatched, ...groups.other].find((g) => g.key === key)
  );
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function pickHighlights(photos: UserPhoto[], limit = 5, random: () => number = Math.random): UserPhoto[] {
  const eligible = photos.filter((p) => !p.hidden && (p.averageRating ?? 0) >= HIGHLIGHT_MIN_RATING);
  const bySpecies = new Map(shuffle(eligible, random).map((p) => [p.parentScientificName, p]));
  return shuffle([...bySpecies.values()], random).slice(0, limit);
}

export function formatPhotoDate(date: string | null): string {
  if (!date) return "";
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

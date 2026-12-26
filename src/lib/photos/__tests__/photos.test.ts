import { describe, it, expect } from "vitest";
import { formatPhotoDate, groupPhotos, needsHideConfirmation, parseCatalogNumber, pickHighlights } from "../photos";
import type { UserPhoto } from "../types";

function photo(sourceId: string, overrides: Partial<UserPhoto> = {}): UserPhoto {
  return {
    sourceId,
    commonName: "American Robin",
    scientificName: "Turdus migratorius",
    parentScientificName: "Turdus migratorius",
    speciesCode: "amerob",
    isOther: false,
    averageRating: null,
    ratingCount: 0,
    observedOn: "2026-06-01",
    location: null,
    checklistId: null,
    photographer: "Test Birder",
    width: null,
    height: null,
    hidden: false,
    missingState: null,
    isCover: false,
    onLifeList: true,
    ...overrides,
  };
}

const ids = (photos: UserPhoto[]) => photos.map((p) => p.sourceId);

describe("groupPhotos", () => {
  it("orders by rating, then votes, then newest, with unrated last", () => {
    const { bySpecies } = groupPhotos([
      photo("1"),
      photo("2", { observedOn: "2026-07-01" }),
      photo("3", { averageRating: 4, ratingCount: 1 }),
      photo("4", { averageRating: 4, ratingCount: 3 }),
      photo("5", { averageRating: 5, ratingCount: 1 }),
    ]);
    expect(ids(bySpecies.get("Turdus migratorius")!.photos)).toEqual(["5", "4", "3", "2", "1"]);
  });

  it("puts a chosen cover first", () => {
    const { bySpecies } = groupPhotos([
      photo("1", { averageRating: 5, ratingCount: 9 }),
      photo("2", { isCover: true }),
    ]);
    expect(ids(bySpecies.get("Turdus migratorius")!.photos)).toEqual(["2", "1"]);
  });

  it("separates other, unmatched and hidden photos", () => {
    const result = groupPhotos([
      photo("1"),
      photo("2", { parentScientificName: "A b/c", isOther: true, onLifeList: false }),
      photo("3", { parentScientificName: "Buteo lineatus", onLifeList: false }),
      photo("4", { hidden: true }),
    ]);
    expect([...result.bySpecies.keys()]).toEqual(["Turdus migratorius"]);
    expect(result.other).toHaveLength(1);
    expect(result.unmatched).toHaveLength(1);
    expect(ids(result.hidden)).toEqual(["4"]);
  });
});

describe("pickHighlights", () => {
  const species = (n: number) => ({ averageRating: 4, ratingCount: 1, parentScientificName: `S ${n}` });

  it("takes any visible photo averaging 4+ stars", () => {
    const picks = pickHighlights([
      photo("1", species(1)),
      photo("2", { ...species(2), averageRating: 3.9, ratingCount: 9 }),
      photo("3", { ...species(3), averageRating: null, ratingCount: 0 }),
      photo("4", { ...species(4), hidden: true }),
      photo("5", { ...species(5), averageRating: 5 }),
    ]);
    expect(ids(picks).sort()).toEqual(["1", "5"]);
  });

  it("never repeats a species but can pick any of its photos", () => {
    const photos = [photo("1", species(1)), photo("2", species(1)), photo("3", species(1)), photo("4", species(2))];
    const seen = new Set<string>();
    for (let i = 0; i < 300; i++) {
      const picks = pickHighlights(photos);
      expect(picks).toHaveLength(2);
      expect(new Set(picks.map((p) => p.parentScientificName)).size).toBe(2);
      ids(picks).forEach((id) => seen.add(id));
    }
    expect([...seen].sort()).toEqual(["1", "2", "3", "4"]);
  });

  it("limits the set and varies it", () => {
    const photos = Array.from({ length: 20 }, (_, i) => photo(String(i + 1), species(i)));
    const sets = Array.from({ length: 20 }, () => ids(pickHighlights(photos)));
    expect(sets.every((s) => s.length === 5)).toBe(true);
    expect(new Set(sets.map((s) => s.join())).size).toBeGreaterThan(1);
  });
});

describe("parseCatalogNumber", () => {
  it.each([
    ["ML123456789", "123456789"],
    [" 123456789 ", "123456789"],
    ["https://macaulaylibrary.org/asset/123456789?x=1", "123456789"],
    ["https://macaulaylibrary.org/asset/123456789/embed", "123456789"],
    ["https://example.com/asset/123", null],
    ["robin", null],
  ])("parses %s", (input, expected) => {
    expect(parseCatalogNumber(input)).toBe(expected);
  });
});

it("formats dates without shifting the day", () => {
  expect(formatPhotoDate("2026-12-24")).toBe("Dec 24, 2026");
});

describe("needsHideConfirmation", () => {
  it.each([
    [0, 100, 10_000, false],
    [4, 10, 6, false],
    [10, 100, 90, false],
    [11, 100, 89, true],
    [5, 10, 5, true],
    [1, 20_000, 10_000, true],
  ])("%i missing of %i with %i file rows: %s", (missing, total, fileRows, expected) => {
    expect(needsHideConfirmation(missing, total, fileRows)).toBe(expected);
  });
});

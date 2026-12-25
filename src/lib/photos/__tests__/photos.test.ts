import { describe, it, expect } from "vitest";
import { formatPhotoDate, groupPhotos, parseCatalogNumber, pickHighlights } from "../photos";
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
  it("needs 4+ stars and 2+ votes, one per species, skipping hidden", () => {
    const good = { averageRating: 4, ratingCount: 2 };
    expect(
      ids(
        pickHighlights([
          photo("1", good),
          photo("2", { averageRating: 5, ratingCount: 2 }),
          photo("3", { averageRating: 5, ratingCount: 1, parentScientificName: "B b" }),
          photo("4", { averageRating: 3.9, ratingCount: 5, parentScientificName: "C c" }),
          photo("5", { ...good, hidden: true, parentScientificName: "D d" }),
          photo("6", { ...good, parentScientificName: "E e" }),
        ]),
      ),
    ).toEqual(["2", "6"]);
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

import { beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({ auth: vi.fn(), getUserPhotos: vi.fn(), getSpeciesPhotos: vi.fn() }));
vi.mock("@/lib/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db/photos", () => ({ getUserPhotos: mocks.getUserPhotos }));
vi.mock("@/lib/photos/species-photos", async (original) => ({
  ...(await original<typeof import("@/lib/photos/species-photos")>()),
  getSpeciesPhotos: mocks.getSpeciesPhotos,
}));

import { GET } from "../route";

const get = (species: string) =>
  GET(new NextRequest(`http://localhost/api/birds/photos?${new URLSearchParams({ species })}`));

const own = {
  sourceId: "123",
  parentScientificName: "Buteo lineatus",
  scientificName: "Buteo lineatus elegans",
  commonName: "Red-shouldered Hawk (California)",
  photographer: "Me",
  averageRating: null,
  ratingCount: 0,
  observedOn: null,
  hidden: false,
  isCover: false,
  isOther: false,
  onLifeList: true,
};
const example = { source: "inaturalist", imageUrl: "x", pageUrl: "y", photographer: "Pat" };

beforeEach(() => {
  mocks.auth.mockResolvedValue({ user: { id: "u1" } });
  mocks.getUserPhotos.mockResolvedValue([own]);
  mocks.getSpeciesPhotos.mockImplementation(async (names: string[]) => new Map(names.map((n) => [n, example])));
});

it("returns all of the user's photos of a species, best first, and fills in the rest", async () => {
  mocks.getUserPhotos.mockResolvedValue([own, { ...own, sourceId: "456", averageRating: 5, ratingCount: 1 }]);
  const { photos } = await (await get("Buteo lineatus|Turdus migratorius")).json();
  expect(photos["Buteo lineatus"]).toMatchObject({
    source: "own",
    photos: [{ sourceId: "456" }, { sourceId: "123" }],
  });
  expect(photos["Turdus migratorius"].source).toBe("inaturalist");
  expect(mocks.getSpeciesPhotos).toHaveBeenLastCalledWith(["Turdus migratorius"]);
});

it("does not use hidden photos", async () => {
  mocks.getUserPhotos.mockResolvedValue([{ ...own, hidden: true }]);
  const { photos } = await (await get("Buteo lineatus")).json();
  expect(photos["Buteo lineatus"].source).toBe("inaturalist");
});

it("skips user photos when signed out", async () => {
  mocks.auth.mockResolvedValue(null);
  mocks.getUserPhotos.mockClear();
  const { photos } = await (await get("Buteo lineatus")).json();
  expect(photos["Buteo lineatus"].source).toBe("inaturalist");
  expect(mocks.getUserPhotos).not.toHaveBeenCalled();
});

it("rejects empty and oversized requests", async () => {
  expect((await get("")).status).toBe(400);
  expect((await get(Array(21).fill("A b").join("|"))).status).toBe(400);
});

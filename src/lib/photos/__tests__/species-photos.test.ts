import { afterEach, describe, expect, it, vi } from "vitest";
import { getSpeciesPhotos, toSpeciesName } from "../species-photos";

const photo = (id: number, license: string | null) => ({
  id,
  license_code: license,
  attribution_name: "Pat Example",
  medium_url: `https://img.test/${id}/medium.jpg`,
});

function mockResponses(...bodies: unknown[]) {
  const fetchMock = vi.fn();
  for (const body of bodies) {
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ results: body }) });
  }
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("toSpeciesName", () => {
  it.each([
    ["Turdus migratorius", "Turdus migratorius"],
    ["Buteo lineatus elegans", "Buteo lineatus"],
    ["Selasphorus rufus/sasin", null],
    ["Larus occidentalis x glaucescens", null],
    ["Larus sp.", null],
  ])("maps %s", (input, expected) => {
    expect(toSpeciesName(input)).toBe(expected);
  });
});

describe("getSpeciesPhotos", () => {
  it("uses the main photo when its license allows it", async () => {
    mockResponses([{ id: 1, name: "Turdus migratorius", default_photo: photo(10, "cc-by-nc") }]);
    const result = await getSpeciesPhotos(["Turdus migratorius"]);
    expect(result.get("Turdus migratorius")).toMatchObject({
      photographer: "Pat Example",
      pageUrl: "https://www.inaturalist.org/photos/10",
      license: { name: "CC BY-NC" },
    });
  });

  it("skips restricted and no-derivatives photos for a licensed alternate", async () => {
    mockResponses(
      [{ id: 1, name: "Calypte anna", default_photo: photo(10, null) }],
      [{ id: 1, name: "Calypte anna", taxon_photos: [{ photo: photo(11, "cc-by-nd") }, { photo: photo(12, "cc-by") }] }],
    );
    const result = await getSpeciesPhotos(["Calypte anna"]);
    expect(result.get("Calypte anna")?.pageUrl).toContain("/12");
  });

  it("ignores near matches", async () => {
    mockResponses([{ id: 1, name: "Turdus merula", default_photo: photo(10, "cc-by") }]);
    expect((await getSpeciesPhotos(["Turdus migratorius"])).size).toBe(0);
  });

  it("returns nothing when the lookup fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    expect((await getSpeciesPhotos(["Turdus migratorius"])).size).toBe(0);
  });
});

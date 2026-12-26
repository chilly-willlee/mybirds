import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import path from "path";
import { parsePhotoCsv } from "../csv-parser";

const csv = readFileSync(path.join(__dirname, "fixtures/ml-export.csv"), "utf-8");
const { photos, skippedRows } = parsePhotoCsv(csv);
const byId = (id: string) => photos.find((p) => p.sourceId === id)!;

describe("parsePhotoCsv", () => {
  it("keeps valid photos and skips audio and malformed rows", () => {
    expect(photos).toHaveLength(5);
    expect(skippedRows).toBe(2);
  });

  it("treats .00 with no votes as unrated", () => {
    expect(byId("900000001")).toMatchObject({ averageRating: 4.5, ratingCount: 2 });
    expect(byId("900000002")).toMatchObject({ averageRating: null, ratingCount: 0 });
  });

  it("formats locations like eBird and omits blank parts", () => {
    expect(byId("900000001").location).toBe(
      "Golden Gate Park--Middle Lake, San Francisco, California, United States",
    );
    expect(byId("900000004").location).toBe("Test Park, California, United States");
  });

  it("keeps subspecies groups with their parent and flags hybrids and slashes", () => {
    expect(byId("900000003")).toMatchObject({ parentScientificName: "Buteo lineatus", isOther: false });
    expect(byId("900000004").isOther).toBe(true);
    expect(byId("900000005").isOther).toBe(true);
  });

  it("does not keep coordinates or notes", () => {
    const text = JSON.stringify(photos);
    expect(text).not.toContain("37.1");
    expect(text).not.toContain("Private, note");
  });

  it("lists catalog numbers of rows it could not import", () => {
    const [header, row] = csv.split("\n");
    const result = parsePhotoCsv([header, row.replace("Test Birder", "")].join("\n"));
    expect(result.photos).toHaveLength(0);
    expect(result.sourceIds).toEqual(["900000001"]);
  });

  it("rejects other CSV files", () => {
    expect(() => parsePhotoCsv("Row #,Common Name\n1,Robin")).toThrow("Macaulay Library");
  });
});

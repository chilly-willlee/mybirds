import { describe, expect, it } from "vitest";
import { formatCompactAge } from "../relative-time";

const now = new Date(2026, 11, 25, 12, 0);

describe("formatCompactAge", () => {
  it.each([
    ["2026-12-25 12:00", "1 min"],
    ["2026-12-25 12:30", "1 min"],
    ["2026-12-25 11:15", "45 min"],
    ["2026-12-25 11:00", "1 hr"],
    ["2026-12-24 16:00", "20 hr"],
    ["2026-12-24 12:00", "1 d"],
    ["2026-12-22 08:00", "3 d"],
    ["2026-12-01 08:00", "24 d"],
    ["2026-12-25", "today"],
    ["2026-12-24", "1 d"],
  ])("formats %s as %s", (obsDt, expected) => {
    expect(formatCompactAge(obsDt, now)).toBe(expected);
  });
});

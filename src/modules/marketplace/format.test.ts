import { describe, it, expect } from "vitest";
import { formatDuration } from "./format";

describe("formatDuration", () => {
  it.each([[45, "45 min"], [60, "1 h"], [90, "1 h 30 min"]])("%i -> %s", (m, s) => expect(formatDuration(m)).toBe(s));
});

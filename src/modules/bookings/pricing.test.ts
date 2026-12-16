import { describe, it, expect } from "vitest";
import { computeBookingTotalMinor, minorToWholeKes } from "./pricing";

describe("computeBookingTotalMinor", () => {
  it("multiplies confirmed minor unit price by quantity", () => {
    expect(computeBookingTotalMinor(150000, 3)).toBe(450000);
  });

  it("rejects null/non-positive prices and invalid quantities", () => {
    expect(() => computeBookingTotalMinor(null, 1)).toThrow();
    expect(() => computeBookingTotalMinor(0, 1)).toThrow();
    expect(() => computeBookingTotalMinor(150000, 0)).toThrow();
  });
});

describe("minorToWholeKes", () => {
  it("converts minor units to whole shillings", () => {
    expect(minorToWholeKes(150000)).toBe(1500);
  });

  it("rejects fractional shillings or values below 1 KES", () => {
    expect(() => minorToWholeKes(50)).toThrow();
    expect(() => minorToWholeKes(1550)).toThrow();
  });
});

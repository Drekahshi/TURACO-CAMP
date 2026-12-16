import { describe, it, expect } from "vitest";
import { formatMoney } from "./money";

describe("formatMoney", () => {
  it("returns null when the price is not approved", () => {
    expect(formatMoney(null)).toBeNull();
  });
  it("formats minor units as whole shillings", () => {
    expect(formatMoney(100000, "KES")).toContain("1,000");
  });
});

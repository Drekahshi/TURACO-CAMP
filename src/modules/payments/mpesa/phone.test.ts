import { describe, it, expect } from "vitest";
import { maskPhone, normalizeKenyanPhone } from "./phone";

describe("normalizeKenyanPhone", () => {
  it.each([
    ["0712 345 678", "254712345678"],
    ["0110 223 344", "254110223344"],
    ["+254 728 329 560", "254728329560"],
    ["254720353136", "254720353136"],
    ["712345678", "254712345678"],
  ])("normalizes %s -> %s", (input, expected) => {
    expect(normalizeKenyanPhone(input)).toBe(expected);
  });

  it.each(["0812345678", "12345", "+14155552671", "071234567", ""])("rejects %s", (input) => {
    expect(normalizeKenyanPhone(input)).toBeNull();
  });
});

describe("maskPhone", () => {
  it("masks middle digits", () => {
    expect(maskPhone("254712345678")).toBe("25471****678");
  });
});

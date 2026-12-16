import { describe, it, expect } from "vitest";
import { normalizeHost } from "./host";

describe("normalizeHost", () => {
  it.each([
    ["TuracoCamp.com", "turacocamp.com"],
    ["www.turacocamp.com", "turacocamp.com"],
    ["turaco.top:443", "turaco.top"],
  ])("%s -> %s", (input, expected) => expect(normalizeHost(input)).toBe(expected));
});

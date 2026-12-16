import { describe, it, expect } from "vitest";
import { parseCatalogParams, catalogHref } from "./params";

describe("parseCatalogParams", () => {
  it("applies defaults", () => {
    expect(parseCatalogParams({})).toEqual({ q: undefined, category: undefined, page: 1 });
  });
  it("rejects malformed values instead of throwing", () => {
    const p = parseCatalogParams({ q: "   ", category: "../etc", page: "-4" });
    expect(p).toEqual({ q: undefined, category: undefined, page: 1 });
  });
  it("reads the first value of repeated params", () => {
    expect(parseCatalogParams({ category: ["archery", "hiking"] }).category).toBe("archery");
  });
});

describe("catalogHref", () => {
  it("omits defaults and keeps the anchor", () => {
    expect(catalogHref("/", { page: 1 }, "experiences")).toBe("/#experiences");
    expect(catalogHref("/", { category: "archery", page: 2 }, "experiences")).toBe(
      "/?category=archery&page=2#experiences"
    );
  });
});

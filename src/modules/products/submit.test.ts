import { describe, it, expect } from "vitest";
import { productSubmissionSchema, slugifyProductTitle } from "./submit";

describe("slugifyProductTitle", () => {
  it("normalizes titles to lowercase hyphenated slugs", () => {
    expect(slugifyProductTitle("Raw Oloolua Forest Honey (500g)")).toBe("raw-oloolua-forest-honey-500g");
    expect(slugifyProductTitle("   ")).toBe("forest-product");
  });
});

describe("productSubmissionSchema", () => {
  it("accepts a valid community product submission", () => {
    const parsed = productSubmissionSchema.safeParse({
      title: "Pure Acacia Forest Honey",
      categorySlug: "honey-apiary",
      sellerName: "Oloolua Beekeepers Collective",
      sellerPhone: "+254 712 345 678",
      sellerEmail: "",
      isCommunityOperated: true,
      unitLabel: "500g glass jar",
      priceKes: "850",
      stockQty: "24",
      pickupLocation: "Main Visitor Gate",
      description: "Unfiltered wildflower and acacia honey harvested around Oloolua Forest.",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.priceKes).toBe(850);
      expect(parsed.data.stockQty).toBe(24);
      expect(parsed.data.sellerEmail).toBeUndefined();
    }
  });

  it("rejects invalid price and short description", () => {
    const parsed = productSubmissionSchema.safeParse({
      title: "Tee",
      categorySlug: "merchandise",
      sellerName: "Turaco",
      sellerPhone: "0712345678",
      unitLabel: "per shirt",
      priceKes: 0,
      stockQty: 5,
      description: "Too short",
    });
    expect(parsed.success).toBe(false);
  });
});

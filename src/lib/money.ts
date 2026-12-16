/** Prices are stored as integer minor units (cents). null means "price not approved yet". */
export function formatMoney(minor: number | null, currency = "KES"): string | null {
  if (minor === null) return null;
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(minor / 100);
}

/** Single place to change if pricing turns out to be per group instead of per person. */
export const PRICING_UNIT_LABEL = "per person";

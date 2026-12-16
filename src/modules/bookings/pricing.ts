/** Calculates authoritative integer total in minor units (cents). */
export function computeBookingTotalMinor(unitPriceMinor: number | null, quantity: number): number {
  if (unitPriceMinor === null || !Number.isInteger(unitPriceMinor) || unitPriceMinor <= 0) {
    throw new Error("Experience does not have a confirmed positive price.");
  }
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error("Quantity must be at least 1.");
  }
  return unitPriceMinor * quantity;
}

/** Converts integer minor units (e.g. 150000) into whole KES for Daraja STK Push (1500). */
export function minorToWholeKes(amountMinor: number): number {
  if (!Number.isInteger(amountMinor) || amountMinor < 100 || amountMinor % 100 !== 0) {
    throw new Error("M-PESA amount must be a whole shilling multiple of 100 minor units (>= 1 KES).");
  }
  return amountMinor / 100;
}

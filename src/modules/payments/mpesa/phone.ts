/** Normalizes Kenyan mobile numbers (07..., 01..., +254..., 254...) to 254[17]XXXXXXXX. */
export function normalizeKenyanPhone(raw: string): string | null {
  const compact = raw.replace(/[\s()-]/g, "").replace(/^\+/, "");
  let digits = compact;

  if (/^0[17]\d{8}$/.test(compact)) {
    digits = `254${compact.slice(1)}`;
  } else if (/^[17]\d{8}$/.test(compact)) {
    digits = `254${compact}`;
  }

  if (!/^254[17]\d{8}$/.test(digits)) {
    return null;
  }
  return digits;
}

/** Masks middle digits so phone numbers can be safely logged without exposing PII. */
export function maskPhone(phone254: string): string {
  if (phone254.length < 8) return "***";
  return `${phone254.slice(0, 5)}****${phone254.slice(-3)}`;
}

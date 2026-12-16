/** Pure helper (no database import) so it can be unit-tested without Prisma. */
export function normalizeHost(raw: string): string {
  return raw.toLowerCase().replace(/:\d+$/, "").replace(/^www\./, "");
}

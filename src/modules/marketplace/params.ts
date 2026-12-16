import { z } from "zod";

const schema = z.object({
  q: z.string().trim().max(80).transform((s) => (s === "" ? undefined : s)).optional().catch(undefined),
  category: z.string().regex(/^[a-z0-9-]{1,60}$/).optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(500).catch(1),
});

export type CatalogParams = z.infer<typeof schema>;
type Raw = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export function parseCatalogParams(raw: Raw): CatalogParams {
  return schema.parse({ q: first(raw.q), category: first(raw.category), page: first(raw.page) });
}

export function catalogHref(basePath: string, p: Partial<CatalogParams>, anchor?: string): string {
  const qs = new URLSearchParams();
  if (p.q) qs.set("q", p.q);
  if (p.category) qs.set("category", p.category);
  if (p.page && p.page > 1) qs.set("page", String(p.page));
  const s = qs.toString();
  return `${basePath}${s ? `?${s}` : ""}${anchor ? `#${anchor}` : ""}`;
}

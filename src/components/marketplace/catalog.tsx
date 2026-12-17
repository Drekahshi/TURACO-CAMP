import Link from "next/link";
import { Search } from "lucide-react";
import { catalogHref, type CatalogParams } from "@/modules/marketplace/params";
import { listCatalog } from "@/modules/marketplace/queries";
import { ExperienceCard } from "./experience-card";

type Props = {
  orgId: string;
  params: CatalogParams;
  categories: { slug: string; name: string }[];
  basePath: string;
  anchor?: string;
};

export async function Catalog({ orgId, params, categories, basePath, anchor }: Props) {
  const { items, total, page, pageCount } = await listCatalog(orgId, params);
  const filtered = Boolean(params.q || params.category);
  const chip = (active: boolean) =>
    `rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
      active
        ? "border-[var(--brand)] bg-[var(--brand)] text-white"
        : "border-[var(--line)] bg-white hover:border-[var(--brand)] hover:text-[var(--brand)]"
    }`;

  return (
    <section id={anchor} aria-labelledby="catalog-heading" className="mx-auto max-w-6xl px-4 pt-16">
      <h2 id="catalog-heading" className="font-display text-3xl font-semibold leading-tight">
        All experiences
      </h2>
      <p className="mt-1 text-[var(--ink-soft)]">
        Every guided activity open for booking in Oloolua Forest.
      </p>

      <form
        action={`${basePath}${anchor ? `#${anchor}` : ""}`}
        method="get"
        role="search"
        className="mt-5 flex max-w-xl gap-2"
      >
        {params.category && (
          <input type="hidden" name="category" value={params.category} />
        )}
        <label htmlFor="q" className="sr-only">
          Search experiences
        </label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={params.q ?? ""}
          placeholder="Archery, night walk, bamboo hike…"
          maxLength={80}
          className="min-h-11 flex-1 rounded-lg border border-[var(--line)] bg-white px-4 text-sm focus:border-[var(--brand)] focus:outline-none"
        />
        <button type="submit" className="btn btn-accent">
          <Search aria-hidden size={18} />
          Search
        </button>
      </form>

      {categories.length > 0 && (
        <nav aria-label="Filter by activity type" className="mt-4 flex flex-wrap gap-2">
          <Link
            href={catalogHref(basePath, { q: params.q }, anchor)}
            aria-current={!params.category ? "true" : undefined}
            className={chip(!params.category)}
          >
            All
          </Link>
          {categories.map((c) => (
            <Link
              key={c.slug}
              href={catalogHref(basePath, { q: params.q, category: c.slug }, anchor)}
              aria-current={params.category === c.slug ? "true" : undefined}
              className={chip(params.category === c.slug)}
            >
              {c.name}
            </Link>
          ))}
        </nav>
      )}

      <p aria-live="polite" className="mt-6 text-sm text-[var(--ink-soft)]">
        {total === 0
          ? ""
          : `${total} ${total === 1 ? "experience" : "experiences"}`}
      </p>

      {items.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-[var(--line)] bg-[var(--mist)] p-10 text-center">
          <p className="font-display text-xl">
            {filtered
              ? "Nothing in the forest matches that search."
              : "No experiences are open for booking yet."}
          </p>
          {filtered && (
            <Link href={catalogHref(basePath, {}, anchor)} className="btn btn-accent mt-4">
              Clear filters
            </Link>
          )}
        </div>
      ) : (
        <ul className="mt-3 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((e) => (
            <li key={e.id}>
              <ExperienceCard experience={e} />
            </li>
          ))}
        </ul>
      )}

      {pageCount > 1 && (
        <nav aria-label="Pagination" className="mt-8 flex items-center justify-between">
          {page > 1 ? (
            <Link
              className="btn btn-outline border-[var(--line)] text-[var(--ink)]"
              href={catalogHref(basePath, { ...params, page: page - 1 }, anchor)}
            >
              ← Previous
            </Link>
          ) : (
            <span />
          )}
          <span className="text-sm text-[var(--ink-soft)]">
            Page {page} of {pageCount}
          </span>
          {page < pageCount ? (
            <Link
              className="btn btn-outline border-[var(--line)] text-[var(--ink)]"
              href={catalogHref(basePath, { ...params, page: page + 1 }, anchor)}
            >
              Next →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </section>
  );
}

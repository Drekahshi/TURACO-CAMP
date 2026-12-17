"use client";

import { useState, useTransition, useOptimistic } from "react";
import { Star, Eye, EyeOff, ChevronUp, ChevronDown, Loader2 } from "lucide-react";
import type { AdminExperienceRow } from "@/modules/admin/queries";

type Row = AdminExperienceRow;

type PatchPayload = Partial<{ featured: boolean; status: "DRAFT" | "PUBLISHED" | "ARCHIVED"; sortOrder: number }>;

async function patchExperience(id: string, data: PatchPayload): Promise<void> {
  const res = await fetch(`/api/admin/experiences/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error ?? "Update failed.");
  }
}

function StatusBadge({ status }: { status: Row["status"] }) {
  const styles: Record<Row["status"], string> = {
    PUBLISHED: "bg-emerald-50 text-emerald-700 border-emerald-200",
    DRAFT: "bg-amber-50 text-amber-700 border-amber-200",
    ARCHIVED: "bg-gray-50 text-gray-500 border-gray-200",
  };
  const labels: Record<Row["status"], string> = {
    PUBLISHED: "Published",
    DRAFT: "Draft",
    ARCHIVED: "Archived",
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${styles[status]}`}>
      {labels[status]}
    </span>
  );
}

export function ExperiencesTable({ experiences: initial }: { experiences: Row[] }) {
  const [rows, setRows] = useState<Row[]>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState<Record<string, boolean>>({});

  function setRowPending(id: string, val: boolean) {
    setPending((p) => ({ ...p, [id]: val }));
  }

  function updateRow(id: string, data: Partial<Row>) {
    setRows((prev) =>
      prev
        .map((r) => (r.id === id ? { ...r, ...data } : r))
        .sort((a, b) => {
          if (b.sortOrder !== a.sortOrder) return b.sortOrder - a.sortOrder;
          if (b.featured !== a.featured) return b.featured ? 1 : -1;
          return a.title.localeCompare(b.title);
        })
    );
  }

  function clearError(id: string) {
    setErrors((e) => { const n = { ...e }; delete n[id]; return n; });
  }

  async function patch(id: string, data: PatchPayload, optimisticData: Partial<Row>) {
    clearError(id);
    setRowPending(id, true);
    // Optimistic update
    updateRow(id, optimisticData);
    try {
      await patchExperience(id, data);
    } catch (err) {
      // Revert on failure
      const original = initial.find((r) => r.id === id);
      if (original) updateRow(id, original);
      setErrors((e) => ({ ...e, [id]: err instanceof Error ? err.message : "Update failed." }));
    } finally {
      setRowPending(id, false);
    }
  }

  function toggleFeatured(row: Row) {
    patch(row.id, { featured: !row.featured }, { featured: !row.featured });
  }

  function toggleStatus(row: Row) {
    const next = row.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    patch(row.id, { status: next }, { status: next });
  }

  function changeSortOrder(row: Row, delta: number) {
    const next = Math.max(0, Math.min(9999, row.sortOrder + delta));
    if (next === row.sortOrder) return;
    patch(row.id, { sortOrder: next }, { sortOrder: next });
  }

  function handleSortInput(row: Row, raw: string) {
    const val = parseInt(raw, 10);
    if (Number.isNaN(val)) return;
    const next = Math.max(0, Math.min(9999, val));
    patch(row.id, { sortOrder: next }, { sortOrder: next });
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-[var(--line)] text-left text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">
            <th className="px-6 py-3 w-8">#</th>
            <th className="px-4 py-3">Activity</th>
            <th className="px-4 py-3">Category</th>
            <th className="px-4 py-3 text-center">Status</th>
            <th className="px-4 py-3 text-center">Featured</th>
            <th className="px-4 py-3 text-center">Rank</th>
            <th className="px-4 py-3 text-right">Sessions</th>
            <th className="px-4 py-3 text-right">Bookings</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => {
            const isBusy = pending[row.id];
            const rowError = errors[row.id];
            return (
              <>
                <tr
                  key={row.id}
                  className={`border-b border-[var(--line)] transition-colors ${
                    row.status === "ARCHIVED" ? "opacity-50" : ""
                  } ${isBusy ? "bg-[var(--mist)]" : "hover:bg-[var(--mist)]/40"}`}
                >
                  {/* Index */}
                  <td className="px-6 py-4 text-xs text-[var(--ink-soft)]">{idx + 1}</td>

                  {/* Title */}
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      {isBusy && <Loader2 aria-hidden size={14} className="animate-spin text-[var(--ink-soft)] shrink-0" />}
                      <div>
                        <p className="font-medium text-[var(--ink)]">{row.title}</p>
                        <p className="text-xs text-[var(--ink-soft)]">{row.provider.displayName}</p>
                      </div>
                    </div>
                  </td>

                  {/* Category */}
                  <td className="px-4 py-4 text-xs text-[var(--ink-soft)]">{row.category.name}</td>

                  {/* Status toggle */}
                  <td className="px-4 py-4 text-center">
                    <div className="flex flex-col items-center gap-1.5">
                      <StatusBadge status={row.status} />
                      {row.status !== "ARCHIVED" && (
                        <button
                          onClick={() => toggleStatus(row)}
                          disabled={isBusy}
                          title={row.status === "PUBLISHED" ? "Unpublish (hide from public)" : "Publish (show on public site)"}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs text-[var(--ink-soft)] hover:bg-[var(--mist)] hover:text-[var(--brand)] disabled:pointer-events-none"
                        >
                          {row.status === "PUBLISHED" ? (
                            <><EyeOff aria-hidden size={12} /> Hide</>
                          ) : (
                            <><Eye aria-hidden size={12} /> Show</>
                          )}
                        </button>
                      )}
                    </div>
                  </td>

                  {/* Featured toggle */}
                  <td className="px-4 py-4 text-center">
                    <button
                      onClick={() => toggleFeatured(row)}
                      disabled={isBusy || row.status !== "PUBLISHED"}
                      title={
                        row.status !== "PUBLISHED"
                          ? "Publish the activity first to feature it"
                          : row.featured
                          ? "Remove from homepage featured section"
                          : "Pin to homepage featured section"
                      }
                      aria-pressed={row.featured}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors disabled:pointer-events-none disabled:opacity-40 ${
                        row.featured
                          ? "bg-[var(--accent)] text-white"
                          : "border border-[var(--line)] bg-white text-[var(--ink-soft)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                      }`}
                    >
                      <Star aria-hidden size={12} className={row.featured ? "fill-current" : ""} />
                      {row.featured ? "Featured" : "Feature"}
                    </button>
                  </td>

                  {/* Sort order */}
                  <td className="px-4 py-4">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        onClick={() => changeSortOrder(row, -1)}
                        disabled={isBusy || row.sortOrder <= 0}
                        title="Lower rank"
                        className="rounded p-0.5 text-[var(--ink-soft)] hover:bg-[var(--mist)] hover:text-[var(--brand)] disabled:opacity-30 disabled:pointer-events-none"
                      >
                        <ChevronDown aria-hidden size={14} />
                      </button>
                      <input
                        type="number"
                        min={0}
                        max={9999}
                        value={row.sortOrder}
                        disabled={isBusy}
                        onChange={(e) => handleSortInput(row, e.target.value)}
                        className="w-14 rounded-md border border-[var(--line)] bg-white px-2 py-1 text-center text-xs font-mono focus:border-[var(--brand)] focus:outline-none"
                        title="Rank score — higher = shown first in catalog"
                      />
                      <button
                        onClick={() => changeSortOrder(row, 1)}
                        disabled={isBusy || row.sortOrder >= 9999}
                        title="Raise rank"
                        className="rounded p-0.5 text-[var(--ink-soft)] hover:bg-[var(--mist)] hover:text-[var(--brand)] disabled:opacity-30 disabled:pointer-events-none"
                      >
                        <ChevronUp aria-hidden size={14} />
                      </button>
                    </div>
                  </td>

                  {/* Sessions count */}
                  <td className="px-4 py-4 text-right tabular-nums text-[var(--ink-soft)]">
                    {row._count.sessions}
                  </td>

                  {/* Bookings count */}
                  <td className="px-4 py-4 text-right tabular-nums text-[var(--ink-soft)]">
                    {row._count.bookings}
                  </td>
                </tr>

                {rowError && (
                  <tr key={`${row.id}-error`} className="border-b border-[var(--line)] bg-red-50">
                    <td colSpan={8} className="px-6 py-2 text-xs text-red-700">
                      ⚠ {rowError}
                    </td>
                  </tr>
                )}
              </>
            );
          })}
        </tbody>
      </table>

      {rows.length === 0 && (
        <div className="px-6 py-16 text-center text-[var(--ink-soft)]">
          No experiences found. Add some via your database seed.
        </div>
      )}
    </div>
  );
}

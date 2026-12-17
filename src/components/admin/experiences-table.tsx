"use client";

import { useState, useRef } from "react";
import { Star, Eye, EyeOff, GripVertical, Loader2 } from "lucide-react";
import type { AdminExperienceRow } from "@/modules/admin/queries";

type Row = AdminExperienceRow;
type PatchPayload = Partial<{ featured: boolean; status: "DRAFT" | "PUBLISHED" | "ARCHIVED" }>;

// ── API helpers ──────────────────────────────────────────────────────────────

async function apiPatch(id: string, data: PatchPayload): Promise<void> {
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

async function apiReorder(orderedIds: string[]): Promise<void> {
  const res = await fetch("/api/admin/experiences/reorder", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ orderedIds }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error ?? "Reorder failed.");
  }
}

// ── Status badge ─────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: Row["status"] }) {
  const styles: Record<Row["status"], string> = {
    PUBLISHED: "bg-emerald-50 text-emerald-700 border-emerald-200",
    DRAFT:     "bg-amber-50  text-amber-700  border-amber-200",
    ARCHIVED:  "bg-gray-50   text-gray-500   border-gray-200",
  };
  const labels: Record<Row["status"], string> = {
    PUBLISHED: "Published",
    DRAFT:     "Draft",
    ARCHIVED:  "Archived",
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${styles[status]}`}>
      {labels[status]}
    </span>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function ExperiencesTable({ experiences: initial }: { experiences: Row[] }) {
  const [rows, setRows]       = useState<Row[]>(initial);
  const [errors, setErrors]   = useState<Record<string, string>>({});
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const [reordering, setReordering] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  // Drag state — tracked in refs so we don't trigger re-renders mid-drag
  const dragId    = useRef<string | null>(null);
  const dragOver  = useRef<string | null>(null);

  // ── helpers ────────────────────────────────────────────────────────────────

  function setBusy(id: string, val: boolean) {
    setPending((p) => ({ ...p, [id]: val }));
  }

  function clearRowError(id: string) {
    setErrors((e) => { const n = { ...e }; delete n[id]; return n; });
  }

  // ── single-row patch (featured / status) ──────────────────────────────────

  async function patch(id: string, data: PatchPayload, optimistic: Partial<Row>) {
    clearRowError(id);
    setBusy(id, true);
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...optimistic } : r)));
    try {
      await apiPatch(id, data);
    } catch (err) {
      // revert
      setRows((prev) => prev.map((r) => (r.id === id ? (initial.find((x) => x.id === id) ?? r) : r)));
      setErrors((e) => ({ ...e, [id]: err instanceof Error ? err.message : "Update failed." }));
    } finally {
      setBusy(id, false);
    }
  }

  function toggleFeatured(row: Row) {
    patch(row.id, { featured: !row.featured }, { featured: !row.featured });
  }

  function toggleStatus(row: Row) {
    const next = row.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    patch(row.id, { status: next }, { status: next });
  }

  // ── drag-and-drop ──────────────────────────────────────────────────────────

  function onDragStart(e: React.DragEvent<HTMLTableRowElement>, id: string) {
    dragId.current = id;
    e.dataTransfer.effectAllowed = "move";
    // Minimal ghost — just the drag handle area
    e.currentTarget.classList.add("opacity-50");
  }

  function onDragEnd(e: React.DragEvent<HTMLTableRowElement>) {
    e.currentTarget.classList.remove("opacity-50");
    // Clear any remaining drop-target highlight
    document.querySelectorAll("[data-drag-over]").forEach((el) => el.removeAttribute("data-drag-over"));
  }

  function onDragOver(e: React.DragEvent<HTMLTableRowElement>, id: string) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOver.current !== id) {
      // Remove highlight from previous target
      document.querySelectorAll("[data-drag-over]").forEach((el) => el.removeAttribute("data-drag-over"));
      dragOver.current = id;
      e.currentTarget.setAttribute("data-drag-over", "true");
    }
  }

  function onDragLeave(e: React.DragEvent<HTMLTableRowElement>) {
    e.currentTarget.removeAttribute("data-drag-over");
  }

  async function onDrop(e: React.DragEvent<HTMLTableRowElement>, targetId: string) {
    e.preventDefault();
    e.currentTarget.removeAttribute("data-drag-over");

    const sourceId = dragId.current;
    dragId.current   = null;
    dragOver.current = null;

    if (!sourceId || sourceId === targetId) return;

    // Reorder rows locally
    const next = [...rows];
    const fromIdx = next.findIndex((r) => r.id === sourceId);
    const toIdx   = next.findIndex((r) => r.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;

    const moved = next.splice(fromIdx, 1)[0];
    if (!moved) return;
    next.splice(toIdx, 0, moved);
    setRows(next);
    setGlobalError(null);

    // Persist the new order
    setReordering(true);
    try {
      await apiReorder(next.map((r) => r.id));
    } catch (err) {
      // Revert to previous order
      setRows(rows);
      setGlobalError(err instanceof Error ? err.message : "Reorder failed. Please try again.");
    } finally {
      setReordering(false);
    }
  }

  // ── render ─────────────────────────────────────────────────────────────────

  return (
    <div>
      {/* Global saving indicator */}
      <div className="flex items-center justify-between border-b border-[var(--line)] px-6 py-2.5 min-h-[40px]">
        {reordering ? (
          <span className="inline-flex items-center gap-2 text-xs text-[var(--ink-soft)]">
            <Loader2 aria-hidden size={12} className="animate-spin" />
            Saving order…
          </span>
        ) : (
          <span className="text-xs text-[var(--ink-soft)]">
            Drag <GripVertical aria-hidden size={12} className="inline" /> to reorder — top row appears first on the public site.
          </span>
        )}
        {globalError && (
          <span className="text-xs text-red-600">⚠ {globalError}</span>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--line)] text-left text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">
              <th className="w-10 px-4 py-3" aria-label="Drag handle" />
              <th className="w-8 px-2 py-3">#</th>
              <th className="px-4 py-3">Activity</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3 text-center">Status</th>
              <th className="px-4 py-3 text-center">Featured</th>
              <th className="px-4 py-3 text-right">Sessions</th>
              <th className="px-4 py-3 text-right">Bookings</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => {
              const isBusy   = pending[row.id];
              const rowError = errors[row.id];
              return (
                <>
                  <tr
                    key={row.id}
                    draggable
                    onDragStart={(e) => onDragStart(e, row.id)}
                    onDragEnd={onDragEnd}
                    onDragOver={(e) => onDragOver(e, row.id)}
                    onDragLeave={onDragLeave}
                    onDrop={(e) => onDrop(e, row.id)}
                    className={[
                      "border-b border-[var(--line)] transition-colors",
                      "data-[drag-over]:bg-[var(--sage-soft)] data-[drag-over]:border-[var(--sage)]",
                      row.status === "ARCHIVED" ? "opacity-50" : "",
                      isBusy ? "bg-[var(--mist)]" : "hover:bg-[var(--mist)]/40",
                    ].join(" ")}
                  >
                    {/* Drag handle */}
                    <td className="px-4 py-4">
                      <span
                        className="flex cursor-grab items-center justify-center text-[var(--line)] hover:text-[var(--ink-soft)] active:cursor-grabbing"
                        title="Drag to reorder"
                      >
                        <GripVertical aria-hidden size={18} />
                      </span>
                    </td>

                    {/* Position number */}
                    <td className="px-2 py-4 text-xs font-mono text-[var(--ink-soft)]">{idx + 1}</td>

                    {/* Title + provider */}
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        {isBusy && (
                          <Loader2 aria-hidden size={14} className="animate-spin shrink-0 text-[var(--ink-soft)]" />
                        )}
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
                            title={
                              row.status === "PUBLISHED"
                                ? "Hide from public site"
                                : "Show on public site"
                            }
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
                            ? "Publish first to feature"
                            : row.featured
                            ? "Remove from homepage highlights"
                            : "Pin to homepage highlights"
                        }
                        aria-pressed={row.featured}
                        className={[
                          "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                          "disabled:pointer-events-none disabled:opacity-40",
                          row.featured
                            ? "bg-[var(--accent)] text-white"
                            : "border border-[var(--line)] bg-white text-[var(--ink-soft)] hover:border-[var(--accent)] hover:text-[var(--accent)]",
                        ].join(" ")}
                      >
                        <Star aria-hidden size={12} className={row.featured ? "fill-current" : ""} />
                        {row.featured ? "Featured" : "Feature"}
                      </button>
                    </td>

                    {/* Sessions */}
                    <td className="px-4 py-4 text-right tabular-nums text-[var(--ink-soft)]">
                      {row._count.sessions}
                    </td>

                    {/* Bookings */}
                    <td className="px-4 py-4 text-right tabular-nums text-[var(--ink-soft)]">
                      {row._count.bookings}
                    </td>
                  </tr>

                  {rowError && (
                    <tr key={`${row.id}-err`} className="border-b border-[var(--line)] bg-red-50">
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
            No experiences found.
          </div>
        )}
      </div>
    </div>
  );
}

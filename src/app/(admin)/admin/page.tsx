import type { Metadata } from "next";
import { getTenant } from "@/lib/tenant-context";
import { listAllExperiences } from "@/modules/admin/queries";
import { ExperiencesTable } from "@/components/admin/experiences-table";

export const metadata: Metadata = { title: "Experiences" };

export default async function AdminPage() {
  const tenant = await getTenant();
  const experiences = await listAllExperiences(tenant.id);

  const published = experiences.filter((e) => e.status === "PUBLISHED").length;
  const featured = experiences.filter((e) => e.featured).length;

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-display text-3xl font-semibold text-[var(--ink)]">Experiences</h1>
        <p className="mt-1 text-sm text-[var(--ink-soft)]">
          Control which activities appear on the public site and how they are ranked.
        </p>
      </div>

      <div className="mb-6 grid grid-cols-3 gap-4">
        <div className="rounded-xl border border-[var(--line)] bg-white p-5">
          <p className="text-2xl font-bold text-[var(--brand)]">{experiences.length}</p>
          <p className="mt-0.5 text-sm text-[var(--ink-soft)]">Total experiences</p>
        </div>
        <div className="rounded-xl border border-[var(--line)] bg-white p-5">
          <p className="text-2xl font-bold text-[var(--brand)]">{published}</p>
          <p className="mt-0.5 text-sm text-[var(--ink-soft)]">Published</p>
        </div>
        <div className="rounded-xl border border-[var(--line)] bg-white p-5">
          <p className="text-2xl font-bold text-[var(--accent)]">{featured}</p>
          <p className="mt-0.5 text-sm text-[var(--ink-soft)]">Featured on homepage</p>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--line)] bg-white">
        <div className="border-b border-[var(--line)] px-6 py-4">
          <h2 className="font-semibold text-[var(--ink)]">All activities</h2>
          <p className="mt-0.5 text-xs text-[var(--ink-soft)]">
            Higher <strong>rank</strong> = shown first. Toggle <strong>Featured</strong> to pin to the homepage hero. Toggle <strong>Published</strong> to show or hide on the public site.
          </p>
        </div>
        <ExperiencesTable experiences={experiences} />
      </div>
    </div>
  );
}

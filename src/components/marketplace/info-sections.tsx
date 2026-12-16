import type { Tenant } from "@/modules/organizations/tenant";

export function StoriesPreview() {
  // Articles arrive in Milestone 5b (publishing). Until then this is an honest empty state.
  return (
    <section id="stories" aria-labelledby="stories-heading" className="mx-auto max-w-6xl px-4 pt-20">
      <p className="font-mono-tag text-xs uppercase text-[var(--moss)]">Field Notes</p>
      <h2 id="stories-heading" className="font-display mt-1 text-3xl font-semibold">
        Stories from the forest
      </h2>
      <p className="mt-3 max-w-prose text-[var(--ink-soft)]">
        Conservation stories and educational articles will appear here once the first ones are published.
      </p>
    </section>
  );
}

export function AboutSection({ tenant }: { tenant: Tenant }) {
  const about = tenant.config.content.about;
  return (
    <section id="about" aria-labelledby="about-heading" className="mx-auto max-w-6xl px-4 pt-20">
      <div className="grid gap-8 rounded-2xl border border-[var(--line)] bg-[var(--mist)] p-6 md:grid-cols-[1.2fr_1fr] md:p-10">
        <div>
          <p className="font-mono-tag text-xs uppercase text-[var(--moss)]">Community Stewardship · 250 Hectares</p>
          <h2 id="about-heading" className="font-display mt-1 text-3xl font-semibold">
            About {tenant.config.content.shortName ?? tenant.name}
          </h2>
          <p className="mt-3 max-w-prose whitespace-pre-line text-[var(--ink-soft)]">
            {about ?? "An administrator will add this organization's story here."}
          </p>

          <div className="mt-6 rounded-xl border border-[#c7d3e3] bg-[var(--cobalt-soft)]/80 p-4">
            <p className="font-mono-tag text-[11px] uppercase text-[var(--cobalt)]">
              Why our colors come from Hartlaub&apos;s Turaco
            </p>
            <p className="mt-1 text-sm text-[var(--ink-soft)]">
              Resident in Oloolua&apos;s riverine canopy, Hartlaub&apos;s Turaco pairs emerald-green{" "}
              <em>turacoverdin</em> feathers with iridescent violet-cobalt wings, warm forest earth, and a flash of
              crimson-pink <em>turacin</em> in flight.
            </p>
          </div>
        </div>

        <div className="grid gap-4 self-center">
          <div className="rounded-xl border border-[var(--cream)] bg-[var(--cream-soft)] p-5">
            <p className="font-mono-tag text-xs uppercase text-[var(--burnt-orange)]">Vision</p>
            <p className="font-display mt-1.5 text-lg font-medium leading-snug text-[var(--ink)]">
              Connecting people and nature for the sustainable preservation of Oloolua Forest.
            </p>
          </div>
          <div className="rounded-xl border border-[#c7d3e3] bg-[var(--cobalt-soft)] p-5">
            <p className="font-mono-tag text-xs uppercase text-[var(--cobalt)]">Mission</p>
            <p className="font-display mt-1.5 text-lg font-medium leading-snug text-[var(--ink)]">
              Creating unforgettable outdoor adventures with exceptional community-led service.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--line)] bg-white p-5">
            <p className="font-mono-tag text-xs uppercase text-[var(--moss)]">Trail Highlights</p>
            <p className="mt-1.5 text-sm text-[var(--ink-soft)]">
              5 km shaded loop · 7 m Mbagathi waterfall · Historic Mau Mau limestone caves · Towering bamboo groves
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ContactSection({ tenant }: { tenant: Tenant }) {
  const c = tenant.config.content.contact;
  const has = Boolean(c.email || c.phone || c.address);
  return (
    <section id="contact" aria-labelledby="contact-heading" className="mx-auto max-w-6xl px-4 pt-20">
      <p className="font-mono-tag text-xs uppercase text-[var(--moss)]">Visit &amp; Enquiries</p>
      <h2 id="contact-heading" className="font-display mt-1 text-3xl font-semibold">
        Find us and get in touch
      </h2>
      {has ? (
        <dl className="mt-4 grid max-w-xl gap-3">
          {c.address && (
            <div>
              <dt className="font-mono-tag text-xs uppercase text-[var(--ink-soft)]">Location</dt>
              <dd className="mt-0.5">
                {c.mapUrl ? (
                  <a className="underline" href={c.mapUrl}>
                    {c.address}
                  </a>
                ) : (
                  c.address
                )}
              </dd>
            </div>
          )}
          {c.phone && (
            <div>
              <dt className="font-mono-tag text-xs uppercase text-[var(--ink-soft)]">Phone</dt>
              <dd className="mt-0.5 flex flex-wrap gap-x-3 gap-y-1">
                {c.phone.split("/").map((num) => {
                  const trimmed = num.trim();
                  return (
                    <a key={trimmed} className="underline" href={`tel:${trimmed.replace(/\s+/g, "")}`}>
                      {trimmed}
                    </a>
                  );
                })}
              </dd>
            </div>
          )}
          {c.email && (
            <div>
              <dt className="font-mono-tag text-xs uppercase text-[var(--ink-soft)]">Email</dt>
              <dd className="mt-0.5">
                <a className="underline" href={`mailto:${c.email}`}>
                  {c.email}
                </a>
              </dd>
            </div>
          )}
        </dl>
      ) : (
        <p className="mt-3 text-[var(--ink-soft)]">Contact details will be added by an administrator.</p>
      )}
    </section>
  );
}

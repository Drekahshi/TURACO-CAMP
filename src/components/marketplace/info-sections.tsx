"use client";

import { useState } from "react";
import type { Tenant } from "@/modules/organizations/tenant";

// ── About + Stories ───────────────────────────────────────────────────────────

export function AboutSection({ tenant }: { tenant: Tenant }) {
  const [tab, setTab] = useState<"about" | "stories">("about");
  const about = tenant.config.content.about;

  return (
    <section id="about" aria-labelledby="about-heading" className="mx-auto max-w-6xl px-4 pt-20">

      {/* Tab switcher */}
      <div className="mb-6 flex w-fit gap-1 rounded-xl border border-[var(--line)] bg-[var(--mist)] p-1">
        {(["about", "stories"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            aria-pressed={tab === t}
            className={`rounded-lg px-6 py-2 text-sm font-semibold capitalize transition-colors ${
              tab === t
                ? "bg-white text-[var(--brand)] shadow-sm"
                : "text-[var(--ink-soft)] hover:text-[var(--ink)]"
            }`}
          >
            {t === "about" ? "About" : "Stories"}
          </button>
        ))}
      </div>

      {/* ── About tab ── */}
      {tab === "about" && (
        <div className="grid gap-8 rounded-2xl border border-[var(--line)] bg-[var(--mist)] p-6 md:grid-cols-[1.2fr_1fr] md:p-10">
          <div>
            <p className="font-mono-tag text-xs uppercase tracking-widest text-[var(--moss)]">
              Community Stewardship · 250 Hectares
            </p>
            <h2
              id="about-heading"
              className="font-display mt-2 text-3xl font-semibold leading-tight"
            >
              About {tenant.config.content.shortName ?? tenant.name}
            </h2>
            <p className="mt-4 max-w-prose whitespace-pre-line leading-relaxed text-[var(--ink-soft)]">
              {about ??
                "Nestled within Karen's last ancient forest, Turaco connects visitors with Oloolua's wild heart — guided trails, conservation work, and community stories woven into every step."}
            </p>

            <div className="mt-6 rounded-xl border border-[#c7d3e3] bg-[var(--cobalt-soft)]/80 p-4">
              <p className="font-mono-tag text-[11px] uppercase tracking-widest text-[var(--cobalt)]">
                Named after Hartlaub&apos;s Turaco
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-soft)]">
                Our resident bird. Emerald <em>turacoverdin</em> feathers, iridescent violet-cobalt
                wings, the warm tones of forest earth — and in full flight, a sudden flash of
                crimson-pink <em>turacin</em>. The colours of Oloolua, made feather.
              </p>
            </div>
          </div>

          <div className="grid gap-4 self-center">
            <div className="rounded-xl border border-[var(--cream)] bg-[var(--cream-soft)] p-5">
              <p className="font-mono-tag text-xs uppercase tracking-widest text-[var(--burnt-orange)]">
                Vision
              </p>
              <p className="font-display mt-2 text-lg font-medium leading-snug text-[var(--ink)]">
                People and nature, bound together in the living work of preserving Oloolua Forest.
              </p>
            </div>
            <div className="rounded-xl border border-[#c7d3e3] bg-[var(--cobalt-soft)] p-5">
              <p className="font-mono-tag text-xs uppercase tracking-widest text-[var(--cobalt)]">
                Mission
              </p>
              <p className="font-display mt-2 text-lg font-medium leading-snug text-[var(--ink)]">
                Unforgettable outdoor adventures, guided by the community that calls this forest home.
              </p>
            </div>
            <div className="rounded-xl border border-[var(--line)] bg-white p-5">
              <p className="font-mono-tag text-xs uppercase tracking-widest text-[var(--moss)]">
                Inside the Forest
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-soft)]">
                A 5 km shaded loop trail · The 7 m Mbagathi waterfall · Mau Mau limestone caves ·
                Ancient bamboo groves that creak and breathe in the wind
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── Stories tab ── */}
      {tab === "stories" && (
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--mist)] p-6 md:p-10">
          <p className="font-mono-tag text-xs uppercase tracking-widest text-[var(--moss)]">
            Field Notes
          </p>
          <h2 className="font-display mt-2 text-3xl font-semibold leading-tight">
            Voices from the canopy
          </h2>
          <p className="mt-3 max-w-prose leading-relaxed text-[var(--ink-soft)]">
            Conservation dispatches, ranger observations, and community portraits. The first stories
            will appear here as they are written.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { tag: "Conservation",  title: "Following colobus monkeys through the high canopy" },
              { tag: "Community",     title: "How local guides are rewriting what a forest tour means" },
              { tag: "Field Notes",   title: "The limestone caves that sheltered a generation" },
            ].map((card) => (
              <div
                key={card.title}
                className="rounded-xl border border-dashed border-[var(--line)] bg-white/60 p-5 opacity-50"
                aria-hidden="true"
              >
                <p className="font-mono-tag text-[11px] uppercase tracking-widest text-[var(--moss)]">
                  {card.tag}
                </p>
                <p className="font-display mt-2 text-base font-medium leading-snug text-[var(--ink)]">
                  {card.title}
                </p>
                <p className="mt-2 text-xs text-[var(--ink-soft)]">Coming soon</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

// ── Hub ───────────────────────────────────────────────────────────────────────

export function HubSection() {
  const links = [
    {
      icon: "🌿",
      title: "Conservation Updates",
      description:
        "What is happening on the ground — wildlife counts, reforestation progress, and forest health reports.",
      href: "#",
    },
    {
      icon: "🤝",
      title: "Community Partners",
      description:
        "The guides, artisans, and local collectives whose knowledge and craft make every visit worthwhile.",
      href: "#",
    },
    {
      icon: "📋",
      title: "Visitor Guidelines",
      description:
        "What to wear, what to bring, and how to leave the forest exactly as you found it — or better.",
      href: "#",
    },
    {
      icon: "🎓",
      title: "Education Resources",
      description:
        "Curriculum-linked school programmes, self-guided ecology trails, and reading lists for young naturalists.",
      href: "#",
    },
    {
      icon: "📷",
      title: "Photo Gallery",
      description:
        "Seasons in the forest, through the eyes of visitors, rangers, and the wildlife they encounter.",
      href: "#",
    },
    {
      icon: "📞",
      title: "Volunteer & Support",
      description:
        "Join a planting day, sponsor a trail section, or contribute to a community programme of your choice.",
      href: "#",
    },
  ];

  return (
    <section id="hub" aria-labelledby="hub-heading" className="mx-auto max-w-6xl px-4 pt-20">
      <p className="font-mono-tag text-xs uppercase tracking-widest text-[var(--moss)]">
        Community Hub
      </p>
      <h2
        id="hub-heading"
        className="font-display mt-2 text-3xl font-semibold leading-tight"
      >
        More than a visit
      </h2>
      <p className="mt-2 max-w-xl leading-relaxed text-[var(--ink-soft)]">
        Resources, connections, and programmes for everyone who wants a deeper relationship with
        Oloolua — whether you have been once or return every season.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {links.map((item) => (
          <a
            key={item.title}
            href={item.href}
            className="group flex flex-col gap-3 rounded-2xl border border-[var(--line)] bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--sage)] hover:shadow-md"
          >
            <span className="text-2xl" aria-hidden="true">
              {item.icon}
            </span>
            <div>
              <p className="font-semibold text-[var(--ink)] group-hover:text-[var(--brand)]">
                {item.title}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-soft)]">
                {item.description}
              </p>
            </div>
            <span className="mt-auto text-xs font-semibold text-[var(--moss)] group-hover:text-[var(--brand)]">
              Explore →
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}

// ── Contact ───────────────────────────────────────────────────────────────────

export function ContactSection({ tenant }: { tenant: Tenant }) {
  const c = tenant.config.content.contact;
  const has = Boolean(c.email || c.phone || c.address);

  return (
    <section id="contact" aria-labelledby="contact-heading" className="mx-auto max-w-6xl px-4 pt-20 pb-8">
      <p className="font-mono-tag text-xs uppercase tracking-widest text-[var(--moss)]">
        Plan Your Visit
      </p>
      <h2
        id="contact-heading"
        className="font-display mt-2 text-3xl font-semibold leading-tight"
      >
        Find us in the forest
      </h2>
      <p className="mt-2 max-w-xl leading-relaxed text-[var(--ink-soft)]">
        We are open every day from dawn to dusk. Walk-ins are welcome; booking ahead guarantees your
        spot on guided experiences.
      </p>
      {has ? (
        <dl className="mt-6 grid max-w-xl gap-4">
          {c.address && (
            <div className="rounded-xl border border-[var(--line)] bg-[var(--mist)] px-5 py-4">
              <dt className="font-mono-tag text-xs uppercase tracking-widest text-[var(--ink-soft)]">
                Location
              </dt>
              <dd className="mt-1 font-medium">
                {c.mapUrl ? (
                  <a className="underline underline-offset-2 hover:text-[var(--brand)]" href={c.mapUrl}>
                    {c.address}
                  </a>
                ) : (
                  c.address
                )}
              </dd>
            </div>
          )}
          {c.phone && (
            <div className="rounded-xl border border-[var(--line)] bg-[var(--mist)] px-5 py-4">
              <dt className="font-mono-tag text-xs uppercase tracking-widest text-[var(--ink-soft)]">
                Phone
              </dt>
              <dd className="mt-1 flex flex-wrap gap-x-4 gap-y-1 font-medium">
                {c.phone.split("/").map((num) => {
                  const trimmed = num.trim();
                  return (
                    <a
                      key={trimmed}
                      className="underline underline-offset-2 hover:text-[var(--brand)]"
                      href={`tel:${trimmed.replace(/\s+/g, "")}`}
                    >
                      {trimmed}
                    </a>
                  );
                })}
              </dd>
            </div>
          )}
          {c.email && (
            <div className="rounded-xl border border-[var(--line)] bg-[var(--mist)] px-5 py-4">
              <dt className="font-mono-tag text-xs uppercase tracking-widest text-[var(--ink-soft)]">
                Email
              </dt>
              <dd className="mt-1 font-medium">
                <a
                  className="underline underline-offset-2 hover:text-[var(--brand)]"
                  href={`mailto:${c.email}`}
                >
                  {c.email}
                </a>
              </dd>
            </div>
          )}
        </dl>
      ) : (
        <p className="mt-4 leading-relaxed text-[var(--ink-soft)]">
          Contact details will be added shortly. In the meantime, use the booking flow to reach us.
        </p>
      )}
    </section>
  );
}

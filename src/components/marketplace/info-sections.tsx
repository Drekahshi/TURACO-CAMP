"use client";

import { useState } from "react";
import type { Tenant } from "@/modules/organizations/tenant";

// ── About (merged with Stories as a tab) ─────────────────────────────────────

export function AboutSection({ tenant }: { tenant: Tenant }) {
  const [tab, setTab] = useState<"about" | "stories">("about");
  const about = tenant.config.content.about;

  return (
    <section id="about" aria-labelledby="about-heading" className="mx-auto max-w-6xl px-4 pt-20">
      {/* Tab bar */}
      <div className="mb-6 flex gap-1 rounded-xl border border-[var(--line)] bg-[var(--mist)] p-1 w-fit">
        <button
          onClick={() => setTab("about")}
          aria-pressed={tab === "about"}
          className={`rounded-lg px-5 py-2 text-sm font-semibold transition-colors ${
            tab === "about"
              ? "bg-white text-[var(--brand)] shadow-sm"
              : "text-[var(--ink-soft)] hover:text-[var(--ink)]"
          }`}
        >
          About
        </button>
        <button
          onClick={() => setTab("stories")}
          aria-pressed={tab === "stories"}
          className={`rounded-lg px-5 py-2 text-sm font-semibold transition-colors ${
            tab === "stories"
              ? "bg-white text-[var(--brand)] shadow-sm"
              : "text-[var(--ink-soft)] hover:text-[var(--ink)]"
          }`}
        >
          Stories
        </button>
      </div>

      {/* About tab */}
      {tab === "about" && (
        <div className="grid gap-8 rounded-2xl border border-[var(--line)] bg-[var(--mist)] p-6 md:grid-cols-[1.2fr_1fr] md:p-10">
          <div>
            <p className="font-mono-tag text-xs uppercase text-[var(--moss)]">
              Community Stewardship · 250 Hectares
            </p>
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
      )}

      {/* Stories tab */}
      {tab === "stories" && (
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--mist)] p-6 md:p-10">
          <p className="font-mono-tag text-xs uppercase text-[var(--moss)]">Field Notes</p>
          <h2 className="font-display mt-1 text-3xl font-semibold">Stories from the forest</h2>
          <p className="mt-3 max-w-prose text-[var(--ink-soft)]">
            Conservation stories and educational articles will appear here once the first ones are published.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { tag: "Conservation", title: "Tracking colobus monkeys through the canopy" },
              { tag: "Community",    title: "How local guides are reshaping forest tourism" },
              { tag: "Field Notes",  title: "The limestone caves that sheltered a movement" },
            ].map((card) => (
              <div
                key={card.title}
                className="rounded-xl border border-dashed border-[var(--line)] bg-white/60 p-5 opacity-50"
                aria-hidden="true"
              >
                <p className="font-mono-tag text-[11px] uppercase text-[var(--moss)]">{card.tag}</p>
                <p className="font-display mt-1.5 text-base font-medium leading-snug text-[var(--ink)]">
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
      description: "Latest news from our forest stewardship and wildlife monitoring programmes.",
      href: "#",
    },
    {
      icon: "🤝",
      title: "Community Partners",
      description: "Meet the local providers, guides, and artisans who make Turaco possible.",
      href: "#",
    },
    {
      icon: "📋",
      title: "Visitor Guidelines",
      description: "What to bring, how to prepare, and how to leave the forest better than you found it.",
      href: "#",
    },
    {
      icon: "🎓",
      title: "Education Resources",
      description: "School programmes, guided learning trails, and forest ecology materials.",
      href: "#",
    },
    {
      icon: "📷",
      title: "Photo Gallery",
      description: "Moments captured by visitors and rangers across the seasons.",
      href: "#",
    },
    {
      icon: "📞",
      title: "Volunteer & Support",
      description: "Join a conservation day, sponsor a trail, or fund a community programme.",
      href: "#",
    },
  ];

  return (
    <section id="hub" aria-labelledby="hub-heading" className="mx-auto max-w-6xl px-4 pt-20">
      <p className="font-mono-tag text-xs uppercase text-[var(--moss)]">Community Hub</p>
      <h2 id="hub-heading" className="font-display mt-1 text-3xl font-semibold">
        Your gateway to Oloolua
      </h2>
      <p className="mt-2 max-w-xl text-[var(--ink-soft)]">
        Resources, programmes, and community connections — everything beyond the booking.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {links.map((item) => (
          <a
            key={item.title}
            href={item.href}
            className="group flex flex-col gap-3 rounded-2xl border border-[var(--line)] bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--sage)] hover:shadow-md"
          >
            <span className="text-2xl" aria-hidden="true">{item.icon}</span>
            <div>
              <p className="font-semibold text-[var(--ink)] group-hover:text-[var(--brand)]">{item.title}</p>
              <p className="mt-1 text-sm text-[var(--ink-soft)]">{item.description}</p>
            </div>
            <span className="mt-auto text-xs font-semibold text-[var(--moss)] group-hover:text-[var(--brand)]">
              Learn more →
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
                  <a className="underline" href={c.mapUrl}>{c.address}</a>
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
                <a className="underline" href={`mailto:${c.email}`}>{c.email}</a>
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

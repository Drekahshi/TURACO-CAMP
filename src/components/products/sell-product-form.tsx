"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";

type CategoryOption = { slug: string; name: string };
type FieldErrors = Record<string, string[] | undefined>;

export function SellProductForm({ categories, currency }: { categories: CategoryOption[]; currency: string }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitted, setSubmitted] = useState<{ id: string; slug: string } | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setFieldErrors({});

    const fd = new FormData(event.currentTarget);
    const payload = {
      title: String(fd.get("title") ?? ""),
      categorySlug: String(fd.get("categorySlug") ?? ""),
      sellerName: String(fd.get("sellerName") ?? ""),
      sellerPhone: String(fd.get("sellerPhone") ?? ""),
      sellerEmail: String(fd.get("sellerEmail") ?? ""),
      isCommunityOperated: fd.get("isCommunityOperated") === "on",
      unitLabel: String(fd.get("unitLabel") ?? ""),
      priceKes: Number(fd.get("priceKes") ?? 0),
      stockQty: Number(fd.get("stockQty") ?? 0),
      pickupLocation: String(fd.get("pickupLocation") ?? ""),
      description: String(fd.get("description") ?? ""),
    };

    try {
      const res = await fetch("/api/products/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not submit your product.");
        if (data.issues) setFieldErrors(data.issues);
        return;
      }
      setSubmitted(data.product);
      event.currentTarget.reset();
    } catch {
      setError("Network error while submitting. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--mist)] p-8">
        <h2 className="font-display text-2xl font-semibold">Product submitted for review</h2>
        <p className="mt-2 text-[var(--ink-soft)]">
          Thank you. Your listing has been saved as a <strong className="text-[var(--ink)]">draft</strong> (reference{" "}
          <code className="rounded bg-white px-1.5 py-0.5 text-sm">{submitted.slug}</code>). Once an administrator reviews
          the details and pricing, it will go live on the Products page.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={() => setSubmitted(null)} className="btn btn-accent">
            Submit another product
          </button>
          <Link href="/products" className="btn border border-[var(--line)] bg-white text-[var(--ink)]">
            Back to Products
          </Link>
        </div>
      </div>
    );
  }

  const inputCls = "mt-1 w-full rounded-lg border border-[var(--line)] bg-white px-3.5 py-2.5";
  const errFor = (key: string) =>
    fieldErrors[key]?.[0] ? <p className="mt-1 text-sm text-[var(--accent)]">{fieldErrors[key]![0]}</p> : null;

  return (
    <form onSubmit={onSubmit} className="space-y-6 rounded-2xl border border-[var(--line)] bg-white p-6 md:p-8">
      {error && (
        <div role="alert" className="rounded-lg border border-[var(--accent)]/30 bg-[var(--accent)]/10 p-3 text-sm text-[var(--accent)]">
          {error}
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label htmlFor="title" className="block text-sm font-semibold">
            Product name
          </label>
          <input id="title" name="title" required maxLength={80} placeholder="e.g. Raw Oloolua Forest Honey (500g)" className={inputCls} />
          {errFor("title")}
        </div>

        <div>
          <label htmlFor="categorySlug" className="block text-sm font-semibold">
            Category
          </label>
          <select id="categorySlug" name="categorySlug" required className={inputCls} defaultValue={categories[0]?.slug ?? ""}>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
          {errFor("categorySlug")}
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <div>
          <label htmlFor="priceKes" className="block text-sm font-semibold">
            Price ({currency})
          </label>
          <input id="priceKes" name="priceKes" type="number" min={1} max={500000} required placeholder="850" className={inputCls} />
          {errFor("priceKes")}
        </div>

        <div>
          <label htmlFor="unitLabel" className="block text-sm font-semibold">
            Unit / size label
          </label>
          <input id="unitLabel" name="unitLabel" required maxLength={40} placeholder="e.g. 500g jar, per t-shirt" className={inputCls} />
          {errFor("unitLabel")}
        </div>

        <div>
          <label htmlFor="stockQty" className="block text-sm font-semibold">
            Available quantity
          </label>
          <input id="stockQty" name="stockQty" type="number" min={0} max={10000} required defaultValue={10} className={inputCls} />
          {errFor("stockQty")}
        </div>
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-semibold">
          Product description
        </label>
        <textarea
          id="description"
          name="description"
          rows={4}
          required
          minLength={15}
          maxLength={1500}
          placeholder="Describe origin, ingredients/materials, sizing, or packaging."
          className={inputCls}
        />
        {errFor("description")}
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label htmlFor="sellerName" className="block text-sm font-semibold">
            Seller or collective name
          </label>
          <input id="sellerName" name="sellerName" required maxLength={80} placeholder="e.g. Oloolua Beekeepers Collective" className={inputCls} />
          {errFor("sellerName")}
        </div>

        <div>
          <label htmlFor="pickupLocation" className="block text-sm font-semibold">
            Pickup / stall location (optional)
          </label>
          <input id="pickupLocation" name="pickupLocation" maxLength={120} placeholder="e.g. Main Visitor Gate Stall" className={inputCls} />
          {errFor("pickupLocation")}
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <label htmlFor="sellerPhone" className="block text-sm font-semibold">
            Phone / M-PESA contact number
          </label>
          <input id="sellerPhone" name="sellerPhone" type="tel" required placeholder="+254 712 345 678" className={inputCls} />
          {errFor("sellerPhone")}
        </div>

        <div>
          <label htmlFor="sellerEmail" className="block text-sm font-semibold">
            Email (optional)
          </label>
          <input id="sellerEmail" name="sellerEmail" type="email" placeholder="seller@example.com" className={inputCls} />
          {errFor("sellerEmail")}
        </div>
      </div>

      <label className="flex items-center gap-2.5 text-sm">
        <input type="checkbox" name="isCommunityOperated" defaultChecked className="h-4 w-4 accent-[var(--brand)]" />
        <span>This is a community-operated or local artisan product</span>
      </label>

      <div className="flex flex-wrap items-center gap-4 pt-2">
        <button type="submit" disabled={submitting || categories.length === 0} className="btn btn-accent">
          {submitting ? "Submitting..." : "Submit product for review"}
        </button>
        <p className="text-sm text-[var(--ink-soft)]">New listings are reviewed before appearing publicly.</p>
      </div>
    </form>
  );
}

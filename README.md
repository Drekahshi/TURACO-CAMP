# Milestone 1: Marketplace templates

Copy `src/`, `vitest.config.ts` over your Milestone 0 project (it replaces three M0 files:
`config/modules/tenant-config.ts`, `modules/organizations/tenant.ts`, `tenant.test.ts`).

```bash
npm i lucide-react
# Seed change (prisma/seed.ts): use the turaco crimson accent, and add content to the org config
#   branding: { primaryColor: "#123524", accentColor: "#b3262e" }
#   content: { shortName: "Turaco", heroTitle: "Spend a day in Oloolua Forest",
#              heroSubtitle: "Book archery, guided walks, camping and more. Pay with M-PESA before you arrive." }
npm run db:seed && npm run typecheck && npm test && npm run dev
```

Open http://localhost:3000 (the seed maps `localhost` to the Turaco tenant).

## What exists
Homepage (hero, three featured, filterable catalog, stories empty state, about, contact), /experiences,
/experiences/[slug], placeholder /experiences/[slug]/book.

## Still mocked / not built
- Seed experiences are DRAFT with no price, so the homepage shows the empty state until you publish
  approved listings (set status PUBLISHED, priceMinor, add sessions).
- Availability is a list of upcoming sessions only. Spots remaining, holds and the booking page are Milestone 2.
- Stories section is an empty state until Milestone 5b.
- About and contact come from tenant config. None is invented; missing values show a neutral message.
- "per person" pricing label is an assumption (see `PRICING_UNIT_LABEL` in `src/lib/money.ts`).
- No photos yet: cards use a generated gradient until ExperienceMedia rows exist (R2 upload comes later).

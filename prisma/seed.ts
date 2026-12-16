import { PrismaClient } from "@prisma/client";
import type { TenantConfig } from "../src/config/modules/tenant-config";

const prisma = new PrismaClient();

function daysFromNow(days: number, hourUtc: number, durationMin: number) {
  const start = new Date();
  start.setUTCDate(start.getUTCDate() + days);
  start.setUTCHours(hourUtc, 0, 0, 0);
  const end = new Date(start.getTime() + durationMin * 60_000);
  return { startsAt: start, endsAt: end };
}

async function main() {
  const config: TenantConfig = {
    branding: {
      primaryColor: "#133826",
      accentColor: "#e11d74",
    },
    modules: {
      marketplace: true,
      products: true,
      bookings: true,
      publishing: true,
      training: false,
      conservation: true,
      water: false,
      agreements: false,
    },
    booking: {
      holdMinutes: 15,
      currency: "KES",
    },
    content: {
      shortName: "Oloolua Forest",
      heroTitle: "Spend a day in Oloolua Forest",
      heroSubtitle:
        "Book guided nature walks, bird watching, archery, cycling, camping, picnics and more. Pay with M-PESA before you arrive.",
      about:
        "Oloolua Forest Ecotourism connects visitors with community-led outdoor adventures, biodiversity conservation, and locally crafted forest products in Karen, Nairobi. Every booking directly supports local guides and sustainable preservation of the forest.",
      contact: {
        address: "Oloolua Forest Reserve, P.O. Box 97-00502, Karen, Nairobi",
        email: "ecotourismolooluaforest@gmail.com",
        phone: "+254 728 329 560 / +254 720 353 136",
      },
    },
  };

  const org = await prisma.organization.upsert({
    where: { slug: "turaco" },
    update: { name: "Oloolua Forest Ecotourism", config },
    create: {
      slug: "turaco",
      name: "Oloolua Forest Ecotourism",
      config,
    },
  });

  await prisma.organizationDomain.upsert({
    where: { host: "localhost" },
    update: { orgId: org.id, isPrimary: true },
    create: { orgId: org.id, host: "localhost", isPrimary: true },
  });

  await prisma.organizationDomain.upsert({
    where: { host: "127.0.0.1" },
    update: { orgId: org.id, isPrimary: false },
    create: { orgId: org.id, host: "127.0.0.1", isPrimary: false },
  });

  const extraHosts = new Set<string>();
  const addHost = (raw?: string) => {
    if (!raw) return;
    const cleaned = raw
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/\/.*$/, "")
      .replace(/:\d+$/, "")
      .replace(/^www\./, "");
    if (cleaned && cleaned !== "localhost" && cleaned !== "127.0.0.1") {
      extraHosts.add(cleaned);
    }
  };
  addHost(process.env.CANONICAL_ORIGIN);
  addHost(process.env.VERCEL_PROJECT_PRODUCTION_URL);
  addHost(process.env.VERCEL_URL);
  for (const domain of (process.env.SEED_DOMAINS ?? "").split(",")) {
    addHost(domain);
  }
  for (const host of extraHosts) {
    await prisma.organizationDomain.upsert({
      where: { host },
      update: { orgId: org.id, isPrimary: false },
      create: { orgId: org.id, host, isPrimary: false },
    });
  }

  // Reset seeded child records cleanly so re-running db:seed is idempotent.
  await prisma.paymentAttempt.deleteMany({ where: { orgId: org.id } });
  await prisma.booking.deleteMany({ where: { orgId: org.id } });
  await prisma.product.deleteMany({ where: { orgId: org.id } });
  await prisma.productCategory.deleteMany({ where: { orgId: org.id } });
  await prisma.experience.deleteMany({ where: { orgId: org.id } });
  await prisma.experienceCategory.deleteMany({ where: { orgId: org.id } });
  await prisma.experienceProvider.deleteMany({ where: { orgId: org.id } });

  const [
    walksCat,
    birdingCat,
    archeryCat,
    campingCat,
    cyclingCat,
    horseDogCat,
    eventsDiningCat,
    researchCat,
    artsCat,
  ] = await Promise.all([
    prisma.experienceCategory.create({ data: { orgId: org.id, slug: "guided-walks", name: "Walks & Hikes" } }),
    prisma.experienceCategory.create({ data: { orgId: org.id, slug: "bird-watching", name: "Bird Watching" } }),
    prisma.experienceCategory.create({ data: { orgId: org.id, slug: "archery", name: "Archery" } }),
    prisma.experienceCategory.create({ data: { orgId: org.id, slug: "camping-picnics", name: "Camping & Picnics" } }),
    prisma.experienceCategory.create({ data: { orgId: org.id, slug: "cycling-fitness", name: "Cycling & Running" } }),
    prisma.experienceCategory.create({ data: { orgId: org.id, slug: "horse-dog-trails", name: "Horse & Dog Trails" } }),
    prisma.experienceCategory.create({ data: { orgId: org.id, slug: "events-dining", name: "Events, Culture & Choma" } }),
    prisma.experienceCategory.create({ data: { orgId: org.id, slug: "research-education", name: "Research & Education" } }),
    prisma.experienceCategory.create({ data: { orgId: org.id, slug: "arts-painting", name: "Arts & Painting" } }),
  ]);

  const [ecotourismGroup, archeryClub, campHosts, trailRiders] = await Promise.all([
    prisma.experienceProvider.create({
      data: {
        orgId: org.id,
        displayName: "Oloolua Forest Ecotourism Group",
        isCommunityOperated: true,
        contactPhone: "+254 728 329 560",
        contactEmail: "ecotourismolooluaforest@gmail.com",
      },
    }),
    prisma.experienceProvider.create({
      data: {
        orgId: org.id,
        displayName: "Karen Forest Archery Club",
        isCommunityOperated: true,
      },
    }),
    prisma.experienceProvider.create({
      data: {
        orgId: org.id,
        displayName: "Oloolua Forest Glade Hosts",
        isCommunityOperated: true,
      },
    }),
    prisma.experienceProvider.create({
      data: {
        orgId: org.id,
        displayName: "Oloolua Equestrian & Trail Guides",
        isCommunityOperated: true,
      },
    }),
  ]);

  const experiences: Array<{
    slug: string;
    title: string;
    description: string;
    location: string;
    durationMin: number;
    priceMinor: number;
    capacity: number;
    featured: boolean;
    categoryId: string;
    providerId: string;
    requirements: string;
    cancellationPolicy: string;
    media?: Array<{ url: string; alt: string }>;
    sessions: Array<{ startsAt: Date; endsAt: Date }>;
  }> = [
    {
      slug: "forest-archery-session",
      title: "Forest Clearing Archery",
      description:
        "Learn target archery under the shade of indigenous croton trees. Bows, arrows, arm guards, and safety coaching are provided for beginners and experienced archers.",
      location: "Upper Glade Range, Oloolua Forest",
      durationMin: 60,
      priceMinor: 150000,
      capacity: 10,
      featured: true,
      categoryId: archeryCat.id,
      providerId: archeryClub.id,
      requirements: "Closed shoes required. Minimum age 10 years (under-16s accompanied by an adult).",
      cancellationPolicy: "Free rescheduling up to 24 hours before your session.",
      media: [
        {
          url: "/images/exp-archery.jpg",
          alt: "Wooden recurve bow and woven archery target in a sunlit Oloolua Forest glade",
        },
      ],
      sessions: [daysFromNow(1, 7, 60), daysFromNow(2, 11, 60), daysFromNow(4, 7, 60)],
    },
    {
      slug: "guided-nature-walk-waterfall-caves",
      title: "Guided Nature Walks & Waterfall Hike",
      description:
        "Explore the 5 km Oloolua Forest trail along the Mbagathi River past the 7-meter waterfall, historic Mau Mau limestone caves, bamboo groves, and papyrus swamp with a local guide.",
      location: "Main Gate Trailhead, Oloolua Forest",
      durationMin: 120,
      priceMinor: 120000,
      capacity: 15,
      featured: true,
      categoryId: walksCat.id,
      providerId: ecotourismGroup.id,
      requirements: "Sturdy walking shoes, drinking water, insect repellent, and a flashlight/phone torch for the deeper cave chambers.",
      cancellationPolicy: "Full refund or reschedule up to 24 hours before start.",
      media: [
        {
          url: "/images/exp-nature-walk.jpg",
          alt: "Guide leading hikers along the mossy Oloolua Forest waterfall trail",
        },
      ],
      sessions: [daysFromNow(1, 6, 120), daysFromNow(3, 6, 120), daysFromNow(5, 11, 120)],
    },
    {
      slug: "dawn-turaco-bird-watching",
      title: "Dawn Turaco Bird Watching",
      description:
        "Spot Hartlaub's turaco (Tauraco hartlaubi)—famous for its emerald turacoverdin plumage and crimson turacin flight feathers—alongside crowned hornbills and forest sunbirds along the riverine canopy.",
      location: "Riverine Canopy Loop, Oloolua Forest",
      durationMin: 150,
      priceMinor: 180000,
      capacity: 8,
      featured: true,
      categoryId: birdingCat.id,
      providerId: ecotourismGroup.id,
      requirements: "Wear muted colours. Bring binoculars if you have a pair (limited loan pairs available).",
      cancellationPolicy: "Free cancellation or reschedule up to 24 hours prior.",
      media: [
        {
          url: "/images/turaco-bird.jpg",
          alt: "Hartlaub's Turaco perched in Oloolua Forest canopy",
        },
      ],
      sessions: [daysFromNow(1, 4, 150), daysFromNow(3, 4, 150), daysFromNow(6, 4, 150)],
    },
    {
      slug: "overnight-forest-camping",
      title: "Overnight Forest Camping",
      description:
        "Camp inside a quiet, guarded forest glade with washrooms, campfire firewood, and morning access to the Oloolua trails.",
      location: "Bamboo Glade Clearing, Oloolua Forest",
      durationMin: 960,
      priceMinor: 350000,
      capacity: 20,
      featured: true,
      categoryId: campingCat.id,
      providerId: campHosts.id,
      requirements: "Bring your own tent and warm sleeping bag, or arrange tent hire at check-in.",
      cancellationPolicy: "Reschedule up to 48 hours before arrival.",
      media: [
        {
          url: "/images/exp-camping.jpg",
          alt: "Canvas tent and glowing campfire inside a twilight Oloolua Forest clearing",
        },
      ],
      sessions: [daysFromNow(2, 13, 960), daysFromNow(6, 13, 960)],
    },
    {
      slug: "forest-picnic-meadow",
      title: "Shaded Glade Picnics",
      description:
        "Reserve a serene picnic site with rustic wooden tables and benches tucked beside towering bamboo groves and indigenous canopy trees.",
      location: "Bamboo & Picnic Lawn, Oloolua Forest",
      durationMin: 240,
      priceMinor: 80000,
      capacity: 25,
      featured: false,
      categoryId: campingCat.id,
      providerId: campHosts.id,
      requirements: "Bring your own picnic supplies; carry out all non-biodegradable packaging (no single-use plastics).",
      cancellationPolicy: "Free rescheduling up to 12 hours before arrival.",
      media: [
        {
          url: "/images/exp-picnic.jpg",
          alt: "Wooden picnic table beneath green bamboo groves in Oloolua Forest",
        },
      ],
      sessions: [daysFromNow(1, 8, 240), daysFromNow(2, 8, 240)],
    },
    {
      slug: "forest-cycling-biking-trail",
      title: "Forest Cycling & Biking Trails",
      description:
        "Ride shaded single-track and dirt forest loops suited for mountain bikes and gravel riders looking for cool forest air in Karen.",
      location: "Cycling Gate & Perimeter Loop",
      durationMin: 120,
      priceMinor: 100000,
      capacity: 16,
      featured: false,
      categoryId: cyclingCat.id,
      providerId: ecotourismGroup.id,
      requirements: "Helmets mandatory. Bring your own mountain bike or request local rental contacts.",
      cancellationPolicy: "Free reschedule during heavy rain.",
      media: [
        {
          url: "/images/exp-cycling.avif",
          alt: "Sunlit woodland single-track trail through tall canopy trees in Oloolua Forest",
        },
      ],
      sessions: [daysFromNow(1, 5, 120), daysFromNow(4, 5, 120)],
    },
    {
      slug: "morning-jogging-running-pass",
      title: "Jogging & Trail Running Session",
      description:
        "Early-morning soft-surface forest trail loop ideal for solo runners, running clubs, and marathon conditioning.",
      location: "Main Trail Loop, Oloolua Forest",
      durationMin: 90,
      priceMinor: 60000,
      capacity: 30,
      featured: false,
      categoryId: cyclingCat.id,
      providerId: ecotourismGroup.id,
      requirements: "Running shoes with trail grip recommended after rain.",
      cancellationPolicy: "Flexible same-day entry within opening hours.",
      media: [
        {
          url: "/images/exp-running.avif",
          alt: "Morning sunlight filtering onto the soft forest running trail",
        },
      ],
      sessions: [daysFromNow(1, 4, 90), daysFromNow(2, 4, 90)],
    },
    {
      slug: "guided-forest-horse-riding",
      title: "Forest Horse Riding Trail",
      description:
        "Ride well-schooled horses along calm shaded bridle paths through Oloolua Forest with experienced grooms and trail leads.",
      location: "Karen Forest Bridle Gate",
      durationMin: 60,
      priceMinor: 300000,
      capacity: 6,
      featured: false,
      categoryId: horseDogCat.id,
      providerId: trailRiders.id,
      requirements: "Long trousers and closed shoes/boots required. Helmets provided.",
      cancellationPolicy: "Free reschedule up to 24 hours before ride.",
      media: [
        {
          url: "/images/exp-horse-riding.jpg",
          alt: "Guided horseback riding along a shaded bridle path in Oloolua Forest",
        },
      ],
      sessions: [daysFromNow(2, 6, 60), daysFromNow(5, 11, 60)],
    },
    {
      slug: "dog-walking-forest-trail",
      title: "Dog Walking Forest Pass",
      description:
        "Bring your dogs for an energetic morning or afternoon walk along designated forest paths with clean water stations at the gate.",
      location: "Main Trailhead, Oloolua Forest",
      durationMin: 90,
      priceMinor: 70000,
      capacity: 15,
      featured: false,
      categoryId: horseDogCat.id,
      providerId: ecotourismGroup.id,
      requirements: "Dogs must remain on a leash near picnic zones and wildlife areas; bring waste bags.",
      cancellationPolicy: "Free reschedule up to 12 hours prior.",
      media: [
        {
          url: "/images/exp-dog-walk.jpg",
          alt: "Visitor walking dogs along a shaded forest trail in Karen",
        },
      ],
      sessions: [daysFromNow(1, 5, 90), daysFromNow(3, 12, 90)],
    },
    {
      slug: "team-building-forest-day",
      title: "Corporate Team Building Events",
      description:
        "Full or half-day outdoor obstacle challenges, archery relays, guided hikes, and group reflection sessions tailored for teams.",
      location: "Forest Clearing Grounds, Oloolua Forest",
      durationMin: 360,
      priceMinor: 250000,
      capacity: 40,
      featured: false,
      categoryId: eventsDiningCat.id,
      providerId: campHosts.id,
      requirements: "Sports attire and trainers. Custom group catering available on request.",
      cancellationPolicy: "Reschedule up to 72 hours before event date.",
      media: [
        {
          url: "/images/exp-team-building.jpg",
          alt: "Outdoor team-building lawn with timber obstacles and canvas tent",
        },
      ],
      sessions: [daysFromNow(4, 6, 360), daysFromNow(7, 6, 360)],
    },
    {
      slug: "nyama-mbuzi-choma-cultural-gathering",
      title: "Nyama / Mbuzi Choma & Cultural Events",
      description:
        "Celebrate birthdays, family reunions, and cultural gatherings with freshly prepared nyama choma and mbuzi choma in designated forest grounds.",
      location: "Forest Dining Gazebo, Oloolua Forest",
      durationMin: 300,
      priceMinor: 220000,
      capacity: 30,
      featured: false,
      categoryId: eventsDiningCat.id,
      providerId: campHosts.id,
      requirements: "Confirm dietary preferences and guest count at least 24 hours ahead.",
      cancellationPolicy: "Reschedule up to 48 hours prior.",
      media: [
        {
          url: "/images/exp-choma.jpg",
          alt: "Charcoal grill and forest dining gazebo under indigenous trees",
        },
      ],
      sessions: [daysFromNow(3, 9, 300), daysFromNow(6, 9, 300)],
    },
    {
      slug: "bottle-and-canvas-painting",
      title: "Bottle & Canvas Painting",
      description:
        "Unwind in a shaded forest clearing with guided bottle and canvas painting. Upcycled glass bottles, stretched canvases, acrylic paints, and brushes are provided so you leave with your own forest-inspired piece.",
      location: "Art Glade Pavilion, Oloolua Forest",
      durationMin: 120,
      priceMinor: 180000,
      capacity: 16,
      featured: false,
      categoryId: artsCat.id,
      providerId: campHosts.id,
      requirements: "All painting supplies, aprons, and upcycled bottles/canvases are provided. Suitable for beginners and groups.",
      cancellationPolicy: "Free rescheduling up to 24 hours before your session.",
      media: [
        {
          url: "/images/exp-painting.jpg",
          alt: "Outdoor painting workshop table with canvases, painted bottles, and acrylic palettes",
        },
      ],
      sessions: [daysFromNow(2, 8, 120), daysFromNow(4, 11, 120), daysFromNow(6, 8, 120)],
    },
    {
      slug: "forest-research-education-walk",
      title: "Research & School Conservation Education",
      description:
        "Structured field sessions for schools, researchers, and conservation clubs covering indigenous tree nurseries, biodiversity monitoring, and sustainable forestry.",
      location: "Oloolua Nursery & Study Plots",
      durationMin: 180,
      priceMinor: 90000,
      capacity: 35,
      featured: false,
      categoryId: researchCat.id,
      providerId: ecotourismGroup.id,
      requirements: "Notebooks and field shoes recommended. Group leaders bring student roster.",
      cancellationPolicy: "Free reschedule up to 24 hours before visit.",
      media: [
        {
          url: "/images/exp-education.jpg",
          alt: "Indigenous tree seedling nursery and forest conservation study walk",
        },
      ],
      sessions: [daysFromNow(2, 6, 180), daysFromNow(5, 6, 180)],
    },
  ];

  for (const item of experiences) {
    const { sessions, media, ...data } = item;
    await prisma.experience.create({
      data: {
        ...data,
        orgId: org.id,
        currency: "KES",
        status: "PUBLISHED",
        ...(media
          ? {
              media: {
                create: media.map((m, idx) => ({
                  url: m.url,
                  alt: m.alt,
                  position: idx,
                })),
              },
            }
          : {}),
        sessions: {
          create: sessions.map((s) => ({
            startsAt: s.startsAt,
            endsAt: s.endsAt,
            status: "SCHEDULED",
          })),
        },
      },
    });
  }

  const [honeyCat, merchCat, craftsCat] = await Promise.all([
    prisma.productCategory.create({
      data: { orgId: org.id, slug: "honey-apiary", name: "Honey & Apiary" },
    }),
    prisma.productCategory.create({
      data: { orgId: org.id, slug: "merchandise", name: "Merchandise" },
    }),
    prisma.productCategory.create({
      data: { orgId: org.id, slug: "forest-crafts", name: "Forest Crafts" },
    }),
  ]);

  const [beekeepers, merchStudio, woodGuild] = await Promise.all([
    prisma.experienceProvider.create({
      data: {
        orgId: org.id,
        displayName: "Oloolua Beekeepers Collective",
        isCommunityOperated: true,
      },
    }),
    prisma.experienceProvider.create({
      data: {
        orgId: org.id,
        displayName: "Oloolua Forest Studio",
        isCommunityOperated: true,
      },
    }),
    prisma.experienceProvider.create({
      data: {
        orgId: org.id,
        displayName: "Karen Woodcraft Guild",
        isCommunityOperated: true,
      },
    }),
  ]);

  const products: Array<{
    slug: string;
    title: string;
    description: string;
    unitLabel: string;
    priceMinor: number;
    stockQty: number;
    pickupLocation: string;
    featured: boolean;
    categoryId: string;
    providerId: string;
    media?: Array<{ url: string; alt: string }>;
  }> = [
    {
      slug: "raw-oloolua-forest-honey-500g",
      title: "Raw Oloolua Forest Honey",
      description:
        "Cold-extracted wildflower and croton nectar honey harvested from apiaries bordering Oloolua Forest. Unheated and unfiltered to preserve natural enzymes.",
      unitLabel: "500g glass jar",
      priceMinor: 95000,
      stockQty: 28,
      pickupLocation: "Main Visitor Gate Shop",
      featured: true,
      categoryId: honeyCat.id,
      providerId: beekeepers.id,
      media: [{ url: "/images/prod-honey.jpg", alt: "Glass jar of golden raw forest honey with wooden dipper" }],
    },
    {
      slug: "oloolua-forest-cotton-tee",
      title: "Oloolua Forest Organic Cotton Tee",
      description:
        "Heavyweight forest-green t-shirt featuring a minimalist Hartlaub's turaco crest and Oloolua canopy print. Available in sizes S through XL.",
      unitLabel: "per t-shirt",
      priceMinor: 180000,
      stockQty: 16,
      pickupLocation: "Main Visitor Gate Shop",
      featured: true,
      categoryId: merchCat.id,
      providerId: merchStudio.id,
      media: [{ url: "/images/prod-merch.jpg", alt: "Forest-green organic cotton t-shirt and canvas field cap" }],
    },
    {
      slug: "olivewood-honey-dipper-set",
      title: "Hand-Carved Olivewood Honey Dipper & Spoon",
      description:
        "Turned from sustainably pruned East African wild olive branches and finished with food-safe beeswax.",
      unitLabel: "per 2-piece set",
      priceMinor: 65000,
      stockQty: 14,
      pickupLocation: "Karen Artisan Stall",
      featured: true,
      categoryId: craftsCat.id,
      providerId: woodGuild.id,
      media: [{ url: "/images/prod-olivewood.jpg", alt: "Hand-carved East African olivewood honey dipper and serving spoon" }],
    },
    {
      slug: "raw-comb-honey-350g",
      title: "Wild Forest Comb Honey",
      description:
        "Freshly cut golden honeycomb sealed in pure beeswax, packed straight from the hive.",
      unitLabel: "350g jar",
      priceMinor: 110000,
      stockQty: 9,
      pickupLocation: "Main Visitor Gate Shop",
      featured: false,
      categoryId: honeyCat.id,
      providerId: beekeepers.id,
      media: [{ url: "/images/prod-honey.jpg", alt: "Raw wild forest honey in glass jar" }],
    },
    {
      slug: "oloolua-trail-field-cap",
      title: "Oloolua Trail Embroidered Cap",
      description:
        "Breathable washed-canvas cap with stitched Turaco crimson feather detail for sunny forest walks.",
      unitLabel: "per cap",
      priceMinor: 120000,
      stockQty: 22,
      pickupLocation: "Main Visitor Gate Shop",
      featured: false,
      categoryId: merchCat.id,
      providerId: merchStudio.id,
      media: [{ url: "/images/prod-merch.jpg", alt: "Washed-canvas Oloolua trail cap and forest apparel" }],
    },
  ];

  for (const product of products) {
    const { media, ...data } = product;
    await prisma.product.create({
      data: {
        ...data,
        orgId: org.id,
        currency: "KES",
        status: "PUBLISHED",
        ...(media
          ? {
              media: {
                create: media.map((m, idx) => ({
                  url: m.url,
                  alt: m.alt,
                  position: idx,
                })),
              },
            }
          : {}),
      },
    });
  }

  console.log("Seeded Oloolua Forest Ecotourism tenant, 13 published experiences, and 5 published products.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

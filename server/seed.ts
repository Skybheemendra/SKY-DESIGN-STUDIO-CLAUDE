import fs from 'node:fs';
import path from 'node:path';
import { hashPassword } from './auth.ts';
import { getDb } from './db.ts';
import {
  generateArchitecturalCadBuffer,
  generateArchitecturalPdfBuffer,
  type SamplePlanSpec,
} from './sampleGenerators.ts';
import {
  ensureStorageDirectories,
  processAndStoreImage,
  ROOT_DIR,
  storePrivateDocument,
} from './storage.ts';

interface SeedPlanInput {
  spec: SamplePlanSpec;
  categorySlug: string;
  description: string;
  featured: boolean;
  downloadCount: number;
  imageFiles: string[];
}

const CATEGORIES = [
  {
    name: '2BHK',
    slug: '2bhk',
    description: 'Compact, cross-ventilated two-bedroom residences engineered for smart space efficiency.',
    sortOrder: 1,
  },
  {
    name: '3BHK',
    slug: '3bhk',
    description: 'Balanced three-bedroom Indian family homes with dedicated pooja and utility zoning.',
    sortOrder: 2,
  },
  {
    name: '4BHK',
    slug: '4bhk',
    description: 'Expansive multi-generational layouts featuring home offices and double-height living rooms.',
    sortOrder: 3,
  },
  {
    name: 'Duplex',
    slug: 'duplex',
    description: 'Two-level interconnected residences maximizing vertical volume on compact urban plots.',
    sortOrder: 4,
  },
  {
    name: 'Villa',
    slug: 'villa',
    description: 'Luxury courtyard villas integrating indoor-outdoor decks, landscaping, and natural light.',
    sortOrder: 5,
  },
  {
    name: 'Commercial',
    slug: 'commercial',
    description: 'Mixed-use showrooms, boutique studio spaces, and retail-plus-office floor plates.',
    sortOrder: 6,
  },
];

const SEED_PLANS: SeedPlanInput[] = [
  {
    categorySlug: '3bhk',
    featured: true,
    downloadCount: 418,
    description:
      'Designed specifically for a standard Indian 30x40 ft east-facing plot, this Vastu-compliant 3BHK residence pairs a sheltered car porch with an airy open-plan living and dining core. Full cross-ventilation, a dedicated northeast pooja alcove, and a rear utility terrace ensure effortless daily living with zero wasted corridor area.',
    imageFiles: [
      'src/assets/images/plan_30x40_east_3bhk_1794679223166.jpg',
      'src/assets/images/floorplan_blueprint_preview_1794679225773.jpg',
      'src/assets/images/interior_living_showcase_1794679224880.jpg',
    ],
    spec: {
      title: '30x40 East-Facing Modern 3BHK Residence',
      slug: '30x40-3bhk-east-facing',
      plotSize: '30x40 ft',
      plotArea: 1200,
      builtUpArea: 1680,
      floors: 2,
      bedrooms: 3,
      bathrooms: 3,
      facing: 'East',
      vastu: true,
      estimatedCost: '₹28L – ₹34L',
    },
  },
  {
    categorySlug: 'villa',
    featured: true,
    downloadCount: 356,
    description:
      'A serene 40x60 ft tropical courtyard villa crafted around a central reflecting court and timber pergola deck. Double-height living room glazing captures northern daylight while deep cantilevered overhangs keep the interior cool through Indian summers.',
    imageFiles: [
      'src/assets/images/plan_40x60_luxury_villa_1794679223917.jpg',
      'src/assets/images/interior_living_showcase_1794679224880.jpg',
      'src/assets/images/floorplan_blueprint_preview_1794679225773.jpg',
    ],
    spec: {
      title: '40x60 Courtyard Luxury 4BHK Villa',
      slug: '40x60-courtyard-luxury-villa',
      plotSize: '40x60 ft',
      plotArea: 2400,
      builtUpArea: 3250,
      floors: 2,
      bedrooms: 4,
      bathrooms: 4,
      facing: 'North',
      vastu: true,
      estimatedCost: '₹62L – ₹75L',
    },
  },
  {
    categorySlug: 'duplex',
    featured: true,
    downloadCount: 294,
    description:
      'Engineered for high-density urban neighborhoods on a narrow 20x40 ft plot, this north-facing duplex integrates a stilt-level car bay, vertical teak privacy louvers, and a sunlit double-height dining shaft connected to an upper terrace garden.',
    imageFiles: [
      'src/assets/images/plan_20x40_duplex_1794679223488.jpg',
      'src/assets/images/floorplan_blueprint_preview_1794679225773.jpg',
    ],
    spec: {
      title: '20x40 Urban Narrow-Plot Slatted Duplex',
      slug: '20x40-urban-narrow-plot-duplex',
      plotSize: '20x40 ft',
      plotArea: 800,
      builtUpArea: 1420,
      floors: 3,
      bedrooms: 3,
      bathrooms: 3,
      facing: 'North',
      vastu: true,
      estimatedCost: '₹24L – ₹29L',
    },
  },
  {
    categorySlug: '2bhk',
    featured: true,
    downloadCount: 512,
    description:
      'An affordable single-story 2BHK tropical home designed on a 30x40 ft plot with a generous shaded sit-out verandah. Ideal for tier-2 cities, weekend retreats, and retirement homes seeking low maintenance and timeless natural stone materiality.',
    imageFiles: [
      'src/assets/images/plan_2bhk_courtyard_1794679224291.jpg',
      'src/assets/images/floorplan_blueprint_preview_1794679225773.jpg',
    ],
    spec: {
      title: '30x40 Verandah Single-Floor 2BHK Home',
      slug: '30x40-verandah-2bhk-home',
      plotSize: '30x40 ft',
      plotArea: 1200,
      builtUpArea: 980,
      floors: 1,
      bedrooms: 2,
      bathrooms: 2,
      facing: 'East',
      vastu: true,
      estimatedCost: '₹16L – ₹20L',
    },
  },
  {
    categorySlug: '4bhk',
    featured: false,
    downloadCount: 221,
    description:
      'Expansive contemporary residence on a 50x80 ft corner parcel featuring separate formal drawing and family lounge zones, guest suite on the ground level, and cantilevered timber-clad master suite above.',
    imageFiles: [
      'src/assets/images/hero_modern_villa_1794679221942.jpg',
      'src/assets/images/interior_living_showcase_1794679224880.jpg',
      'src/assets/images/floorplan_blueprint_preview_1794679225773.jpg',
    ],
    spec: {
      title: '50x80 Cantilever Pavilion 4BHK House',
      slug: '50x80-cantilever-pavilion-4bhk',
      plotSize: '50x80 ft',
      plotArea: 4000,
      builtUpArea: 4400,
      floors: 2,
      bedrooms: 4,
      bathrooms: 5,
      facing: 'North-East',
      vastu: true,
      estimatedCost: '₹88L – ₹1.05Cr',
    },
  },
  {
    categorySlug: 'commercial',
    featured: false,
    downloadCount: 179,
    description:
      'Boutique commercial retail-and-office building on a 40x60 ft main-road site. Column-free ground floor showroom glazing maximizes street frontage while two upper office floors share a central lift core and fire-compliant staircase.',
    imageFiles: [
      'src/assets/images/plan_commercial_studio_1794679223268.jpg',
      'src/assets/images/floorplan_blueprint_preview_1794679225773.jpg',
    ],
    spec: {
      title: '40x60 Boutique Retail & Studio Complex',
      slug: '40x60-boutique-commercial-complex',
      plotSize: '40x60 ft',
      plotArea: 2400,
      builtUpArea: 6100,
      floors: 3,
      bedrooms: 0,
      bathrooms: 6,
      facing: 'West',
      vastu: false,
      estimatedCost: '₹95L – ₹1.2Cr',
    },
  },
  {
    categorySlug: '3bhk',
    featured: false,
    downloadCount: 263,
    description:
      'Thoughtfully proportioned west-facing 30x50 ft 3BHK plan featuring a recessed entrance foyer that shields the living room from harsh afternoon sun, paired with an internal kitchen garden and service corridor.',
    imageFiles: [
      'src/assets/images/plan_30x40_east_3bhk_1794679223166.jpg',
      'src/assets/images/floorplan_blueprint_preview_1794679225773.jpg',
    ],
    spec: {
      title: '30x50 Recessed-Porch 3BHK Family Plan',
      slug: '30x50-recessed-porch-3bhk',
      plotSize: '30x50 ft',
      plotArea: 1500,
      builtUpArea: 1450,
      floors: 1,
      bedrooms: 3,
      bathrooms: 3,
      facing: 'West',
      vastu: true,
      estimatedCost: '₹24L – ₹29L',
    },
  },
  {
    categorySlug: 'duplex',
    featured: false,
    downloadCount: 187,
    description:
      'South-facing 30x40 ft Vastu-adapted duplex incorporating a southeast kitchen, southwest master suite, and generous front setback parking. Clean structural grid reduces RCC beam span costs for contractors.',
    imageFiles: [
      'src/assets/images/plan_20x40_duplex_1794679223488.jpg',
      'src/assets/images/interior_living_showcase_1794679224880.jpg',
      'src/assets/images/floorplan_blueprint_preview_1794679225773.jpg',
    ],
    spec: {
      title: '30x40 South-Facing Grid Duplex House',
      slug: '30x40-south-facing-grid-duplex',
      plotSize: '30x40 ft',
      plotArea: 1200,
      builtUpArea: 1920,
      floors: 2,
      bedrooms: 3,
      bathrooms: 3,
      facing: 'South',
      vastu: true,
      estimatedCost: '₹32L – ₹38L',
    },
  },
];

export async function seedDatabaseIfEmpty(force = false): Promise<void> {
  ensureStorageDirectories();
  const db = getDb();

  const existingCount = (db.prepare('SELECT COUNT(*) as c FROM plans').get() as { c: number }).c;
  if (existingCount > 0 && !force) {
    return;
  }

  // Seed Admin & Demo Customer accounts
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@skydesignstudio.in';
  const adminPassword = process.env.ADMIN_PASSWORD || 'SkyAdmin@2026';

  const existingAdmin = db.prepare('SELECT id FROM users WHERE email = ?').get(adminEmail);
  if (!existingAdmin) {
    db.prepare(
      `INSERT INTO users (name, email, password_hash, role, provider, city, email_verified)
       VALUES (?, ?, ?, 'admin', 'email', 'Bengaluru', 1)`
    ).run('Bheemendra Sky', adminEmail, hashPassword(adminPassword));
  }

  const demoCustomerEmail = 'aarav.sharma@example.in';
  const existingCustomer = db.prepare('SELECT id FROM users WHERE email = ?').get(demoCustomerEmail);
  let demoCustomerId: number;
  if (!existingCustomer) {
    const info = db
      .prepare(
        `INSERT INTO users (name, email, password_hash, role, provider, phone, city, email_verified)
         VALUES (?, ?, ?, 'customer', 'email', ?, ?, 1)`
      )
      .run('Aarav Sharma', demoCustomerEmail, hashPassword('SkyUser@2026'), '+91 98450 22190', 'Pune');
    demoCustomerId = Number(info.lastInsertRowid);
  } else {
    demoCustomerId = (existingCustomer as { id: number }).id;
  }

  // Seed Categories
  const categoryMap = new Map<string, number>();
  for (const cat of CATEGORIES) {
    db.prepare(
      `INSERT OR IGNORE INTO categories (name, slug, description, sort_order) VALUES (?, ?, ?, ?)`
    ).run(cat.name, cat.slug, cat.description, cat.sortOrder);
    const row = db.prepare('SELECT id FROM categories WHERE slug = ?').get(cat.slug) as { id: number };
    categoryMap.set(cat.slug, row.id);
  }

  // Seed Plans + Images + Private PDFs + Private CAD DXF/DWG
  for (const item of SEED_PLANS) {
    const existingPlan = db.prepare('SELECT id FROM plans WHERE slug = ?').get(item.spec.slug);
    if (existingPlan) continue;

    const categoryId = categoryMap.get(item.categorySlug)!;
    const planResult = db
      .prepare(
        `INSERT INTO plans (
          title, slug, description, category_id, plot_size, plot_area_sqft,
          built_up_area_sqft, floors, bedrooms, bathrooms, facing, vastu_compliant,
          estimated_cost, price_inr, status, featured, download_count
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'published', ?, ?)`
      )
      .run(
        item.spec.title,
        item.spec.slug,
        item.description,
        categoryId,
        item.spec.plotSize,
        item.spec.plotArea,
        item.spec.builtUpArea,
        item.spec.floors,
        item.spec.bedrooms,
        item.spec.bathrooms,
        item.spec.facing,
        item.spec.vastu ? 1 : 0,
        item.spec.estimatedCost,
        item.featured ? 1 : 0,
        item.downloadCount
      );

    const planId = Number(planResult.lastInsertRowid);

    // Process and store high-res images + WebP thumbnails
    let firstImagePrivatePath = '';
    let firstImageSize = 0;

    for (let idx = 0; idx < item.imageFiles.length; idx++) {
      const imgPath = path.join(ROOT_DIR, item.imageFiles[idx]);
      if (!fs.existsSync(imgPath)) continue;
      const buf = fs.readFileSync(imgPath);
      const stored = await processAndStoreImage(buf, item.spec.slug, idx);

      if (idx === 0) {
        firstImagePrivatePath = stored.privatePath;
        firstImageSize = stored.sizeBytes;
      }

      db.prepare(
        `INSERT INTO plan_images (plan_id, private_path, thumb_url, webp_url, alt_text, sort_order, is_cover, file_size_bytes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        planId,
        stored.privatePath,
        stored.thumbUrl,
        stored.webpUrl,
        `${item.spec.title} architectural view ${idx + 1}`,
        idx,
        idx === 0 ? 1 : 0,
        stored.sizeBytes
      );
    }

    if (firstImagePrivatePath) {
      db.prepare(
        `INSERT INTO plan_files (plan_id, file_type, original_name, private_path, mime_type, file_size_bytes)
         VALUES (?, 'image', ?, ?, 'image/jpeg', ?)`
      ).run(planId, `${item.spec.slug}-elevation.jpg`, firstImagePrivatePath, firstImageSize);
    }

    // Generate & store valid architectural PDF
    const pdfBuffer = generateArchitecturalPdfBuffer(item.spec);
    const storedPdf = storePrivateDocument(pdfBuffer, 'pdf', item.spec.slug, `${item.spec.slug}-blueprint.pdf`);
    db.prepare(
      `INSERT INTO plan_files (plan_id, file_type, original_name, private_path, mime_type, file_size_bytes)
       VALUES (?, 'pdf', ?, ?, 'application/pdf', ?)`
    ).run(planId, `${item.spec.slug}-blueprint.pdf`, storedPdf.privatePath, storedPdf.sizeBytes);

    // Generate & store valid architectural CAD DXF/DWG
    const cadBuffer = generateArchitecturalCadBuffer(item.spec);
    const storedCad = storePrivateDocument(cadBuffer, 'cad', item.spec.slug, `${item.spec.slug}-cad.dxf`);
    db.prepare(
      `INSERT INTO plan_files (plan_id, file_type, original_name, private_path, mime_type, file_size_bytes)
       VALUES (?, 'cad', ?, ?, 'application/acad', ?)`
    ).run(planId, `${item.spec.slug}-cad.dxf`, storedCad.privatePath, storedCad.sizeBytes);
  }

  // Seed initial download history & wishlist for demo customer
  const firstTwoPlans = db.prepare('SELECT id FROM plans ORDER BY id ASC LIMIT 2').all() as Array<{ id: number }>;
  for (const p of firstTwoPlans) {
    db.prepare('INSERT OR IGNORE INTO wishlist (user_id, plan_id) VALUES (?, ?)').run(demoCustomerId, p.id);
    db.prepare(
      "INSERT INTO downloads (user_id, plan_id, file_type, ip_address) VALUES (?, ?, 'pdf', '127.0.0.1')"
    ).run(demoCustomerId, p.id);
  }
}

// Allow running directly via `npx tsx server/seed.ts`
if (process.argv[1] && process.argv[1].endsWith('seed.ts')) {
  seedDatabaseIfEmpty(true)
    .then(() => {
      console.log('Sky Design Studio database seeded successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}

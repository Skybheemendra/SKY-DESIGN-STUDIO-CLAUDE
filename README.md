# Sky Design Studio — Architecture, Interiors & House Plan Marketplace

A full-stack architectural studio showcase and digital house-plan marketplace built for Indian homeowners, contractors, civil engineers, and architecture students.

## Features Implemented

- **Public Pages**: Editorial Home page, searchable & filterable House Plans Catalog, Single Plan Detail page with swipeable lightbox gallery, Services, About Us, and Contact / Custom Plan Request form.
- **Authentication & RBAC**: Email + password registration/login (`bcryptjs` hashing + HTTP-only JWT cookies), email verification, password reset flow, Google Sign-In endpoint support, and role-based access control (`customer` / `admin`).
- **Private Storage & Short-Lived Signed Downloads**: Plan high-resolution images, PDFs, and CAD (`.dwg` / `.dxf`) files are stored in `storage/private/` (never publicly exposed) and streamed exclusively via 90-second HMAC-SHA256 signed URLs after verifying authenticated sessions.
- **Image Optimization**: Uploaded images are processed via `sharp` into optimized WebP previews and 640×480 WebP thumbnails.
- **Admin Console (`/admin`)**: Dashboard analytics, top downloaded plans, download audit log, Add/Edit/Delete Plan with 3 separate validated file uploads (multi-image drag-and-drop reordering, PDF max 25MB, CAD max 50MB) + live upload progress bar, category management, user role management, and inquiry inbox.
- **Customer Workspace (`/account`)**: Download history, saved wishlist plans, and profile settings.
- **SEO**: Dynamic page titles/OpenGraph tags, Schema.org JSON-LD (`ArchitectureFirm` & `Product`), dynamic `/sitemap.xml`, and `/robots.txt`.

## Folder Structure

```
├── index.html                  # HTML entry with Google Fonts & Schema.org JSON-LD
├── schema.sql                  # Relational database schema (users, categories, plans, plan_images, plan_files, downloads, wishlist, inquiries)
├── server.ts                   # Express + Vite full-stack server entry point
├── server/
│   ├── auth.ts                 # bcrypt, JWT cookies, RBAC middleware, sanitization
│   ├── db.ts                   # SQLite connection & query layer
│   ├── sampleGenerators.ts     # Valid architectural PDF & CAD DXF generators
│   ├── seed.ts                 # Idempotent database & sample asset seeder (8 plans)
│   └── storage.ts              # Private storage, sharp WebP pipeline, HMAC signed URLs
└── src/
    ├── App.tsx                 # React Router & global shell
    ├── context/AppContext.tsx  # Auth, wishlist, dark mode, toast notifications
    ├── components/             # Navbar, Footer, PlanCard, SeoHead, SkeletonCard, WhatsAppFloat
    └── pages/                  # Home, PlansCatalog, PlanDetail, Services, About, Contact, Auth, Account, Admin
```

## Quick Start (Local Development)

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure environment** (copy `.env.example` to `.env` and update secrets for production):
   ```bash
   cp .env.example .env
   ```
3. **Run development server** (automatically initializes SQLite schema & seeds 8 house plans on first boot):
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

### Default Seeded Accounts
- **Admin**: `admin@skydesignstudio.in` / `SkyAdmin@2026`
- **Customer**: `aarav.sharma@example.in` / `SkyUser@2026`

## Production Build & Deployment

1. Build the frontend bundle:
   ```bash
   npm run build
   ```
2. Start the production server (`NODE_ENV=production` serves `dist/` alongside `/api/*`):
   ```bash
   NODE_ENV=production npm start
   ```
   Note: When deploying to containerized hosts (Cloud Run, Render, Railway, Fly.io), mount persistent storage volumes for `data/` and `storage/` or point the storage adapter to S3/Supabase Storage.

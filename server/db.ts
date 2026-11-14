import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR, ensureStorageDirectories, ROOT_DIR } from './storage.ts';

let dbInstance: Database.Database | null = null;

export function getDb(): Database.Database {
  if (dbInstance) return dbInstance;

  ensureStorageDirectories();
  const dbPath = path.join(DATA_DIR, 'sky_design.db');
  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  const schemaPath = path.join(ROOT_DIR, 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schemaSql);

  dbInstance = db;
  return db;
}

export interface PlanRecord {
  id: number;
  title: string;
  slug: string;
  description: string;
  category_id: number;
  category_name: string;
  category_slug: string;
  plot_size: string;
  plot_area_sqft: number;
  built_up_area_sqft: number;
  floors: number;
  bedrooms: number;
  bathrooms: number;
  facing: string;
  vastu_compliant: number;
  estimated_cost: string | null;
  price_inr: number;
  status: 'draft' | 'published';
  featured: number;
  download_count: number;
  created_at: string;
  updated_at: string;
  cover_thumb?: string | null;
  cover_webp?: string | null;
  images?: Array<{
    id: number;
    thumb_url: string;
    webp_url: string;
    alt_text: string;
    sort_order: number;
    is_cover: number;
  }>;
  files?: Array<{
    file_type: 'image' | 'pdf' | 'cad';
    original_name: string;
    file_size_bytes: number;
  }>;
}

export interface PlanQueryFilters {
  q?: string;
  category?: string;
  plotSize?: string;
  bedrooms?: number;
  facing?: string;
  floors?: number;
  minArea?: number;
  maxArea?: number;
  vastu?: boolean;
  featured?: boolean;
  sort?: 'newest' | 'most_downloaded' | 'area_asc' | 'area_desc';
  page?: number;
  limit?: number;
  includeDrafts?: boolean;
}

export function queryPlans(filters: PlanQueryFilters = {}) {
  const db = getDb();
  const conditions: string[] = [];
  const params: Record<string, unknown> = {};

  if (!filters.includeDrafts) {
    conditions.push("p.status = 'published'");
  }

  if (filters.q && filters.q.trim()) {
    conditions.push(
      '(LOWER(p.title) LIKE :q OR LOWER(p.description) LIKE :q OR LOWER(p.plot_size) LIKE :q OR LOWER(c.name) LIKE :q)'
    );
    params.q = `%${filters.q.trim().toLowerCase()}%`;
  }

  if (filters.category && filters.category !== 'all') {
    conditions.push('(c.slug = :category OR LOWER(c.name) = LOWER(:category))');
    params.category = filters.category;
  }

  if (filters.plotSize && filters.plotSize !== 'all') {
    conditions.push('LOWER(p.plot_size) LIKE :plotSize');
    params.plotSize = `%${filters.plotSize.trim().toLowerCase()}%`;
  }

  if (typeof filters.bedrooms === 'number' && !Number.isNaN(filters.bedrooms)) {
    if (filters.bedrooms >= 4) {
      conditions.push('p.bedrooms >= 4');
    } else {
      conditions.push('p.bedrooms = :bedrooms');
      params.bedrooms = filters.bedrooms;
    }
  }

  if (filters.facing && filters.facing !== 'all') {
    conditions.push('LOWER(p.facing) = LOWER(:facing)');
    params.facing = filters.facing;
  }

  if (typeof filters.floors === 'number' && !Number.isNaN(filters.floors)) {
    if (filters.floors >= 3) {
      conditions.push('p.floors >= 3');
    } else {
      conditions.push('p.floors = :floors');
      params.floors = filters.floors;
    }
  }

  if (typeof filters.minArea === 'number' && !Number.isNaN(filters.minArea)) {
    conditions.push('p.plot_area_sqft >= :minArea');
    params.minArea = filters.minArea;
  }

  if (typeof filters.maxArea === 'number' && !Number.isNaN(filters.maxArea)) {
    conditions.push('p.plot_area_sqft <= :maxArea');
    params.maxArea = filters.maxArea;
  }

  if (typeof filters.vastu === 'boolean') {
    conditions.push('p.vastu_compliant = :vastu');
    params.vastu = filters.vastu ? 1 : 0;
  }

  if (filters.featured) {
    conditions.push('p.featured = 1');
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  let orderBy = 'p.created_at DESC, p.id DESC';
  switch (filters.sort) {
    case 'most_downloaded':
      orderBy = 'p.download_count DESC, p.id DESC';
      break;
    case 'area_asc':
      orderBy = 'p.plot_area_sqft ASC, p.id DESC';
      break;
    case 'area_desc':
      orderBy = 'p.plot_area_sqft DESC, p.id DESC';
      break;
    default:
      orderBy = 'p.featured DESC, p.created_at DESC, p.id DESC';
  }

  const page = Math.max(1, filters.page || 1);
  const limit = Math.min(48, Math.max(1, filters.limit || 12));
  const offset = (page - 1) * limit;

  const countRow = db
    .prepare(
      `SELECT COUNT(*) as total
       FROM plans p
       JOIN categories c ON p.category_id = c.id
       ${whereClause}`
    )
    .get(params) as { total: number };

  const rows = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug,
        (SELECT thumb_url FROM plan_images WHERE plan_id = p.id ORDER BY is_cover DESC, sort_order ASC, id ASC LIMIT 1) as cover_thumb,
        (SELECT webp_url FROM plan_images WHERE plan_id = p.id ORDER BY is_cover DESC, sort_order ASC, id ASC LIMIT 1) as cover_webp
       FROM plans p
       JOIN categories c ON p.category_id = c.id
       ${whereClause}
       ORDER BY ${orderBy}
       LIMIT :limit OFFSET :offset`
    )
    .all({ ...params, limit, offset }) as PlanRecord[];

  // Attach file availability summary
  const fileStmt = db.prepare(
    'SELECT file_type, original_name, file_size_bytes FROM plan_files WHERE plan_id = ?'
  );
  const enriched = rows.map((row) => ({
    ...row,
    files: fileStmt.all(row.id) as PlanRecord['files'],
  }));

  return {
    items: enriched,
    total: countRow.total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(countRow.total / limit)),
  };
}

export function getPlanBySlug(slug: string, includeDrafts = false): PlanRecord | null {
  const db = getDb();
  const statusCond = includeDrafts ? '' : "AND p.status = 'published'";
  const plan = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM plans p
       JOIN categories c ON p.category_id = c.id
       WHERE p.slug = ? ${statusCond}`
    )
    .get(slug) as PlanRecord | undefined;

  if (!plan) return null;

  const images = db
    .prepare(
      'SELECT id, thumb_url, webp_url, alt_text, sort_order, is_cover FROM plan_images WHERE plan_id = ? ORDER BY is_cover DESC, sort_order ASC, id ASC'
    )
    .all(plan.id) as PlanRecord['images'];

  const files = db
    .prepare('SELECT file_type, original_name, file_size_bytes FROM plan_files WHERE plan_id = ?')
    .all(plan.id) as PlanRecord['files'];

  return {
    ...plan,
    cover_thumb: images?.[0]?.thumb_url ?? null,
    cover_webp: images?.[0]?.webp_url ?? null,
    images,
    files,
  };
}

export function getPlanById(id: number): PlanRecord | null {
  const db = getDb();
  const plan = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM plans p
       JOIN categories c ON p.category_id = c.id
       WHERE p.id = ?`
    )
    .get(id) as PlanRecord | undefined;

  if (!plan) return null;

  const images = db
    .prepare(
      'SELECT id, thumb_url, webp_url, alt_text, sort_order, is_cover FROM plan_images WHERE plan_id = ? ORDER BY is_cover DESC, sort_order ASC, id ASC'
    )
    .all(plan.id) as PlanRecord['images'];

  const files = db
    .prepare('SELECT file_type, original_name, file_size_bytes FROM plan_files WHERE plan_id = ?')
    .all(plan.id) as PlanRecord['files'];

  return {
    ...plan,
    cover_thumb: images?.[0]?.thumb_url ?? null,
    cover_webp: images?.[0]?.webp_url ?? null,
    images,
    files,
  };
}

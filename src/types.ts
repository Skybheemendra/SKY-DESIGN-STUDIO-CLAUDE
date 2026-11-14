export interface User {
  id: number;
  name: string;
  email: string;
  role: 'customer' | 'admin';
  phone: string | null;
  city: string | null;
  email_verified: number;
  provider: string;
  created_at: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
  plan_count?: number;
}

export interface PlanImage {
  id: number;
  thumb_url: string;
  webp_url: string;
  alt_text: string;
  sort_order: number;
  is_cover: number;
}

export interface PlanFileInfo {
  file_type: 'image' | 'pdf' | 'cad';
  original_name: string;
  file_size_bytes: number;
}

export interface HousePlan {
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
  images?: PlanImage[];
  files?: PlanFileInfo[];
}

export interface DownloadHistoryItem {
  id: number;
  file_type: 'image' | 'pdf' | 'cad';
  downloaded_at: string;
  plan_id: number;
  plan_title: string;
  plan_slug: string;
  plot_size: string;
  category_name: string;
  cover_thumb: string | null;
}

export interface InquiryItem {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  inquiry_type: 'contact' | 'custom_plan';
  plot_size: string | null;
  city: string | null;
  message: string;
  status: 'new' | 'reviewed' | 'archived';
  created_at: string;
}

export interface AdminStats {
  totals: {
    totalPlans: number;
    publishedPlans: number;
    draftPlans: number;
    totalUsers: number;
    totalDownloads: number;
    recordedEvents: number;
    newInquiries: number;
  };
  topPlans: Array<{
    id: number;
    title: string;
    slug: string;
    plot_size: string;
    download_count: number;
    category_name: string;
  }>;
  recentDownloads: Array<{
    id: number;
    file_type: string;
    downloaded_at: string;
    user_name: string;
    user_email: string;
    plan_title: string;
    plan_slug: string;
  }>;
  byCategory: Array<{
    name: string;
    plan_count: number;
    total_downloads: number;
  }>;
}

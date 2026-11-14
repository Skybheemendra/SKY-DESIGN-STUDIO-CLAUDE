import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  Plus,
  Pencil,
  Trash2,
  ArrowUp,
  ArrowDown,
  X,
  Upload,
  FileText,
  FileCode2,
  Image as ImageIcon,
} from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { useApp } from '../context/AppContext';
import type { AdminStats, Category, HousePlan, InquiryItem, User } from '../types';

const IMAGE_MAX = 10 * 1024 * 1024;
const PDF_MAX = 25 * 1024 * 1024;
const CAD_MAX = 50 * 1024 * 1024;

interface NewImageItem {
  file: File;
  previewUrl: string;
}

interface ExistingImageItem {
  id: number;
  thumb_url: string;
}

export function AdminPage() {
  const { user, loadingAuth, notify } = useApp();
  const [tab, setTab] = useState<'overview' | 'plans' | 'categories' | 'users' | 'inquiries'>('overview');

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [plans, setPlans] = useState<HousePlan[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [usersList, setUsersList] = useState<Array<User & { download_count: number }>>([]);
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Plan Editor Modal / Form State
  const [editingPlan, setEditingPlan] = useState<HousePlan | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugManual, setSlugManual] = useState(false);
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<number>(0);
  const [plotSize, setPlotSize] = useState('30x40 ft');
  const [plotArea, setPlotArea] = useState('1200');
  const [builtUpArea, setBuiltUpArea] = useState('1600');
  const [floors, setFloors] = useState('2');
  const [bedrooms, setBedrooms] = useState('3');
  const [bathrooms, setBathrooms] = useState('3');
  const [facing, setFacing] = useState('East');
  const [vastu, setVastu] = useState(true);
  const [estimatedCost, setEstimatedCost] = useState('');
  const [priceInr, setPriceInr] = useState('0');
  const [status, setStatus] = useState<'published' | 'draft'>('published');
  const [featured, setFeatured] = useState(false);

  // 3 Separate File Upload States
  const [existingImages, setExistingImages] = useState<ExistingImageItem[]>([]);
  const [newImages, setNewImages] = useState<NewImageItem[]>([]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [cadFile, setCadFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [submittingPlan, setSubmittingPlan] = useState(false);

  // Category Form
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');

  const loadAllAdminData = async () => {
    setLoading(true);
    try {
      const [statsR, plansR, catsR, usersR, inqR] = await Promise.all([
        fetch('/api/admin/stats', { credentials: 'include' }).then((r) => r.json()),
        fetch('/api/admin/plans', { credentials: 'include' }).then((r) => r.json()),
        fetch('/api/categories', { credentials: 'include' }).then((r) => r.json()),
        fetch('/api/admin/users', { credentials: 'include' }).then((r) => r.json()),
        fetch('/api/admin/inquiries', { credentials: 'include' }).then((r) => r.json()),
      ]);
      setStats(statsR);
      setPlans(plansR.items || []);
      setCategories(catsR.categories || []);
      setUsersList(usersR.users || []);
      setInquiries(inqR.inquiries || []);
    } catch {
      notify.error('Failed to load admin metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAllAdminData();
    }
  }, [user]);

  if (loadingAuth) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="h-8 w-56 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return <Navigate to="/login?redirect=/admin" replace />;
  }

  const autoSlug = (val: string) =>
    val
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80);

  const openNewPlanForm = () => {
    setEditingPlan(null);
    setTitle('');
    setSlug('');
    setSlugManual(false);
    setDescription('');
    setCategoryId(categories[0]?.id || 1);
    setPlotSize('30x40 ft');
    setPlotArea('1200');
    setBuiltUpArea('1650');
    setFloors('2');
    setBedrooms('3');
    setBathrooms('3');
    setFacing('East');
    setVastu(true);
    setEstimatedCost('');
    setPriceInr('0');
    setStatus('published');
    setFeatured(false);
    setExistingImages([]);
    setNewImages([]);
    setPdfFile(null);
    setCadFile(null);
    setUploadProgress(0);
    setFormOpen(true);
  };

  const openEditPlanForm = async (planSummary: HousePlan) => {
    const resp = await fetch(`/api/plans/${planSummary.slug}`, { credentials: 'include' });
    const data = await resp.json();
    const p: HousePlan = data.plan || planSummary;

    setEditingPlan(p);
    setTitle(p.title);
    setSlug(p.slug);
    setSlugManual(true);
    setDescription(p.description);
    setCategoryId(p.category_id);
    setPlotSize(p.plot_size);
    setPlotArea(String(p.plot_area_sqft));
    setBuiltUpArea(String(p.built_up_area_sqft));
    setFloors(String(p.floors));
    setBedrooms(String(p.bedrooms));
    setBathrooms(String(p.bathrooms));
    setFacing(p.facing);
    setVastu(p.vastu_compliant === 1);
    setEstimatedCost(p.estimated_cost || '');
    setPriceInr(String(p.price_inr));
    setStatus(p.status);
    setFeatured(p.featured === 1);
    setExistingImages((p.images || []).map((img) => ({ id: img.id, thumb_url: img.thumb_url })));
    setNewImages([]);
    setPdfFile(null);
    setCadFile(null);
    setUploadProgress(0);
    setFormOpen(true);
  };

  const handleImageFiles = (filesList: FileList | null) => {
    if (!filesList) return;
    const valid: NewImageItem[] = [];
    for (const file of Array.from(filesList)) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        notify.error(`${file.name}: Only JPG, PNG, and WebP images are allowed.`);
        continue;
      }
      if (file.size > IMAGE_MAX) {
        notify.error(`${file.name} exceeds the 10MB image limit.`);
        continue;
      }
      valid.push({ file, previewUrl: URL.createObjectURL(file) });
    }
    setNewImages((prev) => [...prev, ...valid]);
  };

  const handlePdfSelect = (file: File | undefined) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      notify.error('Please upload a valid .pdf file.');
      return;
    }
    if (file.size > PDF_MAX) {
      notify.error('PDF exceeds the 25MB limit.');
      return;
    }
    setPdfFile(file);
  };

  const handleCadSelect = (file: File | undefined) => {
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.dwg') && !lower.endsWith('.dxf')) {
      notify.error('CAD file must have a .dwg or .dxf extension.');
      return;
    }
    if (file.size > CAD_MAX) {
      notify.error('CAD file exceeds the 50MB limit.');
      return;
    }
    setCadFile(file);
  };

  const moveNewImage = (from: number, to: number) => {
    if (to < 0 || to >= newImages.length) return;
    setNewImages((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  };

  const moveExistingImage = (from: number, to: number) => {
    if (to < 0 || to >= existingImages.length) return;
    setExistingImages((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlan && newImages.length === 0) {
      notify.error('Please upload at least one plan image.');
      return;
    }

    const formData = new FormData();
    formData.append('title', title);
    formData.append('slug', slug || autoSlug(title));
    formData.append('description', description);
    formData.append('category_id', String(categoryId));
    formData.append('plot_size', plotSize);
    formData.append('plot_area_sqft', plotArea);
    formData.append('built_up_area_sqft', builtUpArea);
    formData.append('floors', floors);
    formData.append('bedrooms', bedrooms);
    formData.append('bathrooms', bathrooms);
    formData.append('facing', facing);
    formData.append('vastu_compliant', String(vastu));
    formData.append('estimated_cost', estimatedCost);
    formData.append('price_inr', priceInr);
    formData.append('status', status);
    formData.append('featured', String(featured));

    if (editingPlan) {
      formData.append('keepImageIds', JSON.stringify(existingImages.map((img) => img.id)));
    }
    for (const img of newImages) {
      formData.append('images', img.file);
    }
    if (pdfFile) formData.append('pdf', pdfFile);
    if (cadFile) formData.append('cad', cadFile);

    setSubmittingPlan(true);
    setUploadProgress(5);

    try {
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open(editingPlan ? 'PUT' : 'POST', editingPlan ? `/api/admin/plans/${editingPlan.id}` : '/api/admin/plans');
        xhr.withCredentials = true;

        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable) {
            const pct = Math.min(95, Math.round((ev.loaded / ev.total) * 100));
            setUploadProgress(pct);
          }
        };

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            setUploadProgress(100);
            resolve();
          } else {
            try {
              const errJson = JSON.parse(xhr.responseText);
              reject(new Error(errJson.error || 'Upload failed'));
            } catch {
              reject(new Error('Upload failed'));
            }
          }
        };
        xhr.onerror = () => reject(new Error('Network upload error'));
        xhr.send(formData);
      });

      notify.success(editingPlan ? 'House plan updated.' : 'House plan created and published.');
      setFormOpen(false);
      await loadAllAdminData();
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Could not save plan.');
    } finally {
      setSubmittingPlan(false);
    }
  };

  const handleDeletePlan = async (id: number, planTitle: string) => {
    const resp = await fetch(`/api/admin/plans/${id}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (resp.ok) {
      notify.success(`Deleted "${planTitle}".`);
      loadAllAdminData();
    } else {
      notify.error('Could not delete plan.');
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const resp = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ name: newCatName, description: newCatDesc }),
    });
    const data = await resp.json();
    if (!resp.ok) {
      notify.error(data.error || 'Could not create category.');
      return;
    }
    setNewCatName('');
    setNewCatDesc('');
    notify.success('Category added.');
    loadAllAdminData();
  };

  const handleDeleteCategory = async (id: number) => {
    const resp = await fetch(`/api/admin/categories/${id}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    const data = await resp.json();
    if (!resp.ok) {
      notify.error(data.error || 'Could not delete category.');
      return;
    }
    notify.success('Category deleted.');
    loadAllAdminData();
  };

  const handleToggleUserRole = async (targetUser: User) => {
    const nextRole = targetUser.role === 'admin' ? 'customer' : 'admin';
    const resp = await fetch(`/api/admin/users/${targetUser.id}/role`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ role: nextRole }),
    });
    const data = await resp.json();
    if (!resp.ok) {
      notify.error(data.error || 'Failed to update role.');
      return;
    }
    notify.success(`Updated ${targetUser.name} to ${nextRole}.`);
    loadAllAdminData();
  };

  const handleInquiryStatus = async (id: number, nextStatus: 'new' | 'reviewed' | 'archived') => {
    await fetch(`/api/admin/inquiries/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ status: nextStatus }),
    });
    loadAllAdminData();
  };

  return (
    <>
      <SeoHead
        title="Admin Console | Sky Design Studio"
        description="Manage Sky Design Studio house plans, file uploads, categories, users, and download analytics."
        canonicalPath="/admin"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Admin Header */}
        <div className="pb-6 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-sky-700 dark:text-sky-400">
              Protected Studio Console
            </p>
            <h1 className="mt-1 font-display text-3xl font-semibold text-slate-900 dark:text-white">
              Sky Design Studio Admin
            </h1>
          </div>

          <button
            type="button"
            onClick={openNewPlanForm}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg bg-[#0369A1] hover:bg-[#0EA5E9] text-white text-sm font-medium cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Add House Plan
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="mt-6 flex flex-wrap gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 w-fit">
          {(
            [
              ['overview', 'Dashboard'],
              ['plans', `Plans (${plans.length})`],
              ['categories', `Categories (${categories.length})`],
              ['users', `Users (${usersList.length})`],
              ['inquiries', `Inquiries (${inquiries.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-4 py-2 min-h-[40px] rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                tab === key
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="mt-8 text-sm text-slate-500">Loading studio metrics...</div>
        ) : (
          <div className="mt-8">
            {/* TAB 1: OVERVIEW */}
            {tab === 'overview' && stats && (
              <div className="space-y-8">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
                  <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Total Plans</p>
                    <p className="mt-1 text-3xl font-semibold font-mono-tabular text-slate-900 dark:text-white">
                      {stats.totals.totalPlans}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 font-mono-tabular">
                      {stats.totals.publishedPlans} published · {stats.totals.draftPlans} draft
                    </p>
                  </div>
                  <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Registered Users</p>
                    <p className="mt-1 text-3xl font-semibold font-mono-tabular text-slate-900 dark:text-white">
                      {stats.totals.totalUsers}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">Customer &amp; admin accounts</p>
                  </div>
                  <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Total Downloads</p>
                    <p className="mt-1 text-3xl font-semibold font-mono-tabular text-sky-700 dark:text-sky-400">
                      {stats.totals.totalDownloads.toLocaleString('en-IN')}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 font-mono-tabular">
                      {stats.totals.recordedEvents} logged session events
                    </p>
                  </div>
                  <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    <p className="text-xs text-slate-500 dark:text-slate-400">New Inquiries</p>
                    <p className="mt-1 text-3xl font-semibold font-mono-tabular text-amber-600 dark:text-amber-400">
                      {stats.totals.newInquiries}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">Custom plan &amp; studio leads</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white mb-4">
                      Top Downloaded Plans
                    </h2>
                    <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                      {stats.topPlans.map((p) => (
                        <div key={p.id} className="py-3 flex items-center justify-between gap-4">
                          <div>
                            <Link
                              to={`/house-plans/${p.slug}`}
                              className="font-medium text-slate-900 dark:text-white hover:text-sky-600"
                            >
                              {p.title}
                            </Link>
                            <p className="text-xs text-slate-500">
                              {p.category_name} · {p.plot_size}
                            </p>
                          </div>
                          <span className="font-mono-tabular font-semibold text-sky-700 dark:text-sky-400">
                            {p.download_count}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                    <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white mb-4">
                      Recent Download Activity
                    </h2>
                    <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                      {stats.recentDownloads.length === 0 ? (
                        <p className="text-slate-500 text-xs">No downloads recorded yet.</p>
                      ) : (
                        stats.recentDownloads.slice(0, 8).map((ev) => (
                          <div key={ev.id} className="py-3 flex items-center justify-between gap-4">
                            <div>
                              <p className="font-medium text-slate-900 dark:text-white">{ev.plan_title}</p>
                              <p className="text-xs text-slate-500">
                                {ev.user_name} ({ev.user_email})
                              </p>
                            </div>
                            <span className="text-xs font-mono-tabular uppercase font-semibold text-slate-600 dark:text-slate-300">
                              {ev.file_type}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: MANAGE PLANS */}
            {tab === 'plans' && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="py-3.5 px-5">Plan</th>
                        <th className="py-3.5 px-4">Specs</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4">Downloads</th>
                        <th className="py-3.5 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {plans.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                          <td className="py-3.5 px-5">
                            <div className="flex items-center gap-3">
                              {p.cover_thumb && (
                                <img
                                  src={p.cover_thumb}
                                  alt={p.title}
                                  className="w-12 h-9 rounded object-cover shrink-0 bg-slate-200"
                                />
                              )}
                              <div>
                                <p className="font-medium text-slate-900 dark:text-white">{p.title}</p>
                                <p className="text-xs text-slate-500">
                                  {p.category_name} · {p.featured === 1 ? 'Featured' : 'Standard'}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-xs font-mono-tabular text-slate-600 dark:text-slate-300">
                            {p.plot_size} · {p.built_up_area_sqft} sq ft · {p.facing}
                          </td>
                          <td className="py-3.5 px-4 text-xs font-medium">
                            <span
                              className={
                                p.status === 'published'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-amber-600 dark:text-amber-400'
                              }
                            >
                              {p.status === 'published' ? 'Published' : 'Draft'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-mono-tabular text-slate-700 dark:text-slate-200">
                            {p.download_count}
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openEditPlanForm(p)}
                                aria-label={`Edit ${p.title}`}
                                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-sky-500 text-slate-700 dark:text-slate-200 cursor-pointer"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeletePlan(p.id, p.title)}
                                aria-label={`Delete ${p.title}`}
                                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-rose-500 text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 3: CATEGORIES */}
            {tab === 'categories' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-5 p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 h-fit">
                  <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white mb-4">
                    Add Category
                  </h2>
                  <form onSubmit={handleAddCategory} className="space-y-4">
                    <input
                      type="text"
                      required
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder="Category Name (e.g. Farmhouse)"
                      className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                    <textarea
                      rows={3}
                      value={newCatDesc}
                      onChange={(e) => setNewCatDesc(e.target.value)}
                      placeholder="Short architectural description..."
                      className="w-full p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                    <button
                      type="submit"
                      className="px-5 py-2.5 min-h-[44px] rounded-lg bg-[#0369A1] text-white text-sm font-medium cursor-pointer"
                    >
                      Create Category
                    </button>
                  </form>
                </div>

                <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                  {categories.map((cat) => (
                    <div key={cat.id} className="p-5 flex items-center justify-between gap-4">
                      <div>
                        <p className="font-medium text-slate-900 dark:text-white">
                          {cat.name}{' '}
                          <span className="text-xs font-mono-tabular text-slate-400">
                            ({cat.plan_count ?? 0} plans)
                          </span>
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{cat.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat.id)}
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-600 hover:border-rose-500 cursor-pointer"
                        aria-label={`Delete category ${cat.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 4: USERS */}
            {tab === 'users' && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-3.5 px-5">User</th>
                      <th className="py-3.5 px-4">City / Phone</th>
                      <th className="py-3.5 px-4">Downloads</th>
                      <th className="py-3.5 px-4">Role</th>
                      <th className="py-3.5 px-5 text-right">Manage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {usersList.map((u) => (
                      <tr key={u.id}>
                        <td className="py-3.5 px-5">
                          <p className="font-medium text-slate-900 dark:text-white">{u.name}</p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300">
                          {u.city || '—'} · {u.phone || '—'}
                        </td>
                        <td className="py-3.5 px-4 font-mono-tabular">{u.download_count}</td>
                        <td className="py-3.5 px-4 text-xs font-semibold uppercase text-sky-700 dark:text-sky-400">
                          {u.role}
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <button
                            type="button"
                            onClick={() => handleToggleUserRole(u)}
                            className="px-3 py-1.5 min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:border-sky-500 cursor-pointer"
                          >
                            Make {u.role === 'admin' ? 'Customer' : 'Admin'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* TAB 5: INQUIRIES */}
            {tab === 'inquiries' && (
              <div className="space-y-4">
                {inquiries.length === 0 ? (
                  <div className="p-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center text-sm text-slate-500">
                    No customer inquiries received yet.
                  </div>
                ) : (
                  inquiries.map((inq) => (
                    <div
                      key={inq.id}
                      className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-semibold text-sky-700 dark:text-sky-400 uppercase">
                            {inq.inquiry_type === 'custom_plan' ? 'Custom Plan Request' : 'Contact Message'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{inq.status.toUpperCase()}</span>
                          {inq.plot_size && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-tabular">{inq.plot_size}</span>
                            </>
                          )}
                        </div>
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {inq.name} — {inq.email} {inq.phone ? `(${inq.phone})` : ''}
                        </p>
                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{inq.message}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleInquiryStatus(inq.id, 'reviewed')}
                          className="px-3 py-2 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer"
                        >
                          Mark Reviewed
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ADD / EDIT HOUSE PLAN MODAL */}
      {formOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm overflow-y-auto p-4 sm:p-6"
        >
          <div className="max-w-3xl mx-auto my-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
                {editingPlan ? 'Edit House Plan' : 'Add New House Plan'}
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setFormOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePlan} className="p-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Plan Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (!slugManual) setSlug(autoSlug(e.target.value));
                    }}
                    placeholder="30x40 East-Facing Modern 3BHK"
                    className="w-full min-h-[42px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    URL Slug (auto)
                  </label>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => {
                      setSlugManual(true);
                      setSlug(autoSlug(e.target.value));
                    }}
                    className="w-full min-h-[42px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono-tabular text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Architectural Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Category *
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(Number(e.target.value))}
                    className="w-full min-h-[42px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Plot Size *
                  </label>
                  <input
                    type="text"
                    required
                    value={plotSize}
                    onChange={(e) => setPlotSize(e.target.value)}
                    placeholder="30x40 ft"
                    className="w-full min-h-[42px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono-tabular text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Plot Area (sq ft) *
                  </label>
                  <input
                    type="number"
                    required
                    value={plotArea}
                    onChange={(e) => setPlotArea(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono-tabular text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Built-up Area *
                  </label>
                  <input
                    type="number"
                    required
                    value={builtUpArea}
                    onChange={(e) => setBuiltUpArea(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono-tabular text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Floors</label>
                  <input
                    type="number"
                    min={1}
                    value={floors}
                    onChange={(e) => setFloors(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Bedrooms
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={bedrooms}
                    onChange={(e) => setBedrooms(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Bathrooms
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={bathrooms}
                    onChange={(e) => setBathrooms(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Facing</label>
                  <select
                    value={facing}
                    onChange={(e) => setFacing(e.target.value)}
                    className="w-full min-h-[42px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    {['East', 'West', 'North', 'South', 'North-East', 'North-West', 'South-East', 'South-West'].map(
                      (dir) => (
                        <option key={dir} value={dir}>
                          {dir}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Estimated Cost (Optional)
                  </label>
                  <input
                    type="text"
                    value={estimatedCost}
                    onChange={(e) => setEstimatedCost(e.target.value)}
                    placeholder="₹26L – ₹32L"
                    className="w-full min-h-[42px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Price INR (0 = Free)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={priceInr}
                    onChange={(e) => setPriceInr(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as 'published' | 'draft')}
                    className="w-full min-h-[42px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-6">
                <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={vastu}
                    onChange={(e) => setVastu(e.target.checked)}
                    className="w-4 h-4 accent-[#0369A1]"
                  />
                  <span>Vastu Compliant</span>
                </label>
                <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="w-4 h-4 accent-[#0369A1]"
                  />
                  <span>Featured on Homepage</span>
                </label>
              </div>

              {/* THREE SEPARATE UPLOADS */}
              <div className="space-y-5 pt-4 border-t border-slate-200 dark:border-slate-800">
                {/* Upload A: Multiple Plan Images with Reordering */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
                    1. Plan Images (Max 10MB each · First image = Cover)
                  </label>
                  <label className="flex flex-col items-center justify-center p-5 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-sky-500 cursor-pointer text-center">
                    <ImageIcon className="w-6 h-6 text-sky-600 mb-1.5" />
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                      Click to select high-resolution JPG, PNG, or WebP images
                    </span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => handleImageFiles(e.target.files)}
                      className="hidden"
                    />
                  </label>

                  {existingImages.length > 0 && (
                    <div className="mt-3">
                      <p className="text-xs text-slate-500 mb-2">Existing Images (drag or use arrows to reorder):</p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {existingImages.map((img, idx) => (
                          <div
                            key={img.id}
                            draggable
                            onDragStart={() => setDragIndex(idx)}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => {
                              if (dragIndex !== null && dragIndex !== idx) moveExistingImage(dragIndex, idx);
                              setDragIndex(null);
                            }}
                            className="relative rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-100"
                          >
                            <img src={img.thumb_url} alt="" className="aspect-[4/3] w-full object-cover" />
                            <div className="p-1.5 flex items-center justify-between bg-white dark:bg-slate-900 text-xs">
                              <span className="font-mono-tabular text-[11px]">
                                {idx === 0 ? 'Cover' : `#${idx + 1}`}
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => moveExistingImage(idx, idx - 1)}
                                  className="p-1 hover:text-sky-600"
                                  aria-label="Move image left"
                                >
                                  <ArrowUp className="w-3 h-3 -rotate-90" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => moveExistingImage(idx, idx + 1)}
                                  className="p-1 hover:text-sky-600"
                                  aria-label="Move image right"
                                >
                                  <ArrowDown className="w-3 h-3 -rotate-90" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExistingImages((prev) => prev.filter((item) => item.id !== img.id))
                                  }
                                  className="p-1 text-rose-600"
                                  aria-label="Remove image"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {newImages.length > 0 && (
                    <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {newImages.map((item, idx) => (
                        <div
                          key={item.previewUrl}
                          draggable
                          onDragStart={() => setDragIndex(idx)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => {
                            if (dragIndex !== null && dragIndex !== idx) moveNewImage(dragIndex, idx);
                            setDragIndex(null);
                          }}
                          className="rounded-lg border border-sky-300 dark:border-sky-700 overflow-hidden bg-slate-100"
                        >
                          <img src={item.previewUrl} alt="" className="aspect-[4/3] w-full object-cover" />
                          <div className="p-1.5 flex items-center justify-between bg-white dark:bg-slate-900 text-xs">
                            <span className="truncate max-w-[70px] text-[11px]">
                              {existingImages.length === 0 && idx === 0 ? 'Cover' : item.file.name}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => moveNewImage(idx, idx - 1)}
                                className="p-1 hover:text-sky-600"
                              >
                                <ArrowUp className="w-3 h-3 -rotate-90" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveNewImage(idx, idx + 1)}
                                className="p-1 hover:text-sky-600"
                              >
                                <ArrowDown className="w-3 h-3 -rotate-90" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setNewImages((prev) => prev.filter((_, i) => i !== idx))}
                                className="p-1 text-rose-600"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Upload B & C: PDF & CAD */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
                      2. Blueprint PDF (Max 25MB)
                    </label>
                    <label className="flex items-center gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-sky-500 cursor-pointer">
                      <FileText className="w-5 h-5 text-amber-500 shrink-0" />
                      <span className="text-xs text-slate-700 dark:text-slate-300 truncate">
                        {pdfFile ? pdfFile.name : editingPlan ? 'Replace existing PDF...' : 'Upload .PDF file'}
                      </span>
                      <input
                        type="file"
                        accept=".pdf,application/pdf"
                        onChange={(e) => handlePdfSelect(e.target.files?.[0])}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
                      3. CAD File (.dwg / .dxf · Max 50MB)
                    </label>
                    <label className="flex items-center gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-sky-500 cursor-pointer">
                      <FileCode2 className="w-5 h-5 text-sky-600 shrink-0" />
                      <span className="text-xs text-slate-700 dark:text-slate-300 truncate">
                        {cadFile ? cadFile.name : editingPlan ? 'Replace existing CAD...' : 'Upload .DWG / .DXF file'}
                      </span>
                      <input
                        type="file"
                        accept=".dwg,.dxf"
                        onChange={(e) => handleCadSelect(e.target.files?.[0])}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Upload Progress Bar */}
              {submittingPlan && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-mono-tabular text-slate-600 dark:text-slate-300">
                    <span>Uploading &amp; optimizing WebP thumbnails...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-[#0369A1] transition-all duration-150"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-5 py-2.5 min-h-[44px] rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingPlan}
                  className="inline-flex items-center gap-2 px-6 py-2.5 min-h-[44px] rounded-lg bg-[#0369A1] hover:bg-[#0EA5E9] disabled:opacity-60 text-white text-sm font-medium cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  {submittingPlan ? 'Saving Plan...' : editingPlan ? 'Update House Plan' : 'Publish House Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

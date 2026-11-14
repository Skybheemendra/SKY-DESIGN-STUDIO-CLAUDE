import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { PlanCard } from '../components/PlanCard';
import { SeoHead } from '../components/SeoHead';
import { SkeletonCard } from '../components/SkeletonCard';
import type { Category, HousePlan } from '../types';

const FACING_OPTIONS = ['all', 'East', 'West', 'North', 'South', 'North-East'];
const PLOT_SIZE_OPTIONS = ['all', '20x40', '30x40', '30x50', '40x60', '50x80'];

export function PlansCatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [plotSize, setPlotSize] = useState(searchParams.get('plotSize') || 'all');
  const [bedrooms, setBedrooms] = useState(searchParams.get('bedrooms') || '');
  const [facing, setFacing] = useState(searchParams.get('facing') || 'all');
  const [floors, setFloors] = useState(searchParams.get('floors') || '');
  const [minArea, setMinArea] = useState(searchParams.get('minArea') || '');
  const [maxArea, setMaxArea] = useState(searchParams.get('maxArea') || '');
  const [vastuOnly, setVastuOnly] = useState(searchParams.get('vastu') === 'true');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [page, setPage] = useState(Number(searchParams.get('page') || 1));

  const [categories, setCategories] = useState<Category[]>([]);
  const [plans, setPlans] = useState<HousePlan[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    fetch('/api/categories')
      .then((r) => r.json())
      .then((d) => setCategories(d.categories || []))
      .catch(() => {});
  }, []);

  // Sync URL query params -> state if user clicks a category link from header/footer
  useEffect(() => {
    const urlCat = searchParams.get('category') || 'all';
    if (urlCat !== category) setCategory(urlCat);
  }, [searchParams]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (category !== 'all') params.set('category', category);
    if (plotSize !== 'all') params.set('plotSize', plotSize);
    if (bedrooms) params.set('bedrooms', bedrooms);
    if (facing !== 'all') params.set('facing', facing);
    if (floors) params.set('floors', floors);
    if (minArea) params.set('minArea', minArea);
    if (maxArea) params.set('maxArea', maxArea);
    if (vastuOnly) params.set('vastu', 'true');
    if (sort !== 'newest') params.set('sort', sort);
    if (page > 1) params.set('page', String(page));

    setSearchParams(params, { replace: true });

    const apiParams = new URLSearchParams(params);
    apiParams.set('limit', '12');

    setLoading(true);
    setError('');
    fetch(`/api/plans?${apiParams.toString()}`)
      .then((r) => {
        if (!r.ok) throw new Error('Failed to load plans');
        return r.json();
      })
      .then((data) => {
        setPlans(data.items || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
      })
      .catch(() => setError('Unable to load house plans right now. Please try again.'))
      .finally(() => setLoading(false));
  }, [q, category, plotSize, bedrooms, facing, floors, minArea, maxArea, vastuOnly, sort, page]);

  const resetFilters = () => {
    setQ('');
    setCategory('all');
    setPlotSize('all');
    setBedrooms('');
    setFacing('all');
    setFloors('');
    setMinArea('');
    setMaxArea('');
    setVastuOnly(false);
    setSort('newest');
    setPage(1);
  };

  const hasActiveFilters =
    Boolean(q) ||
    category !== 'all' ||
    plotSize !== 'all' ||
    Boolean(bedrooms) ||
    facing !== 'all' ||
    Boolean(floors) ||
    Boolean(minArea) ||
    Boolean(maxArea) ||
    vastuOnly;

  const filterControls = (
    <div className="space-y-6">
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
          Category
        </label>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              setCategory('all');
              setPage(1);
            }}
            className={`w-full flex items-center justify-between px-3 py-2 min-h-[40px] rounded-lg text-sm transition-colors cursor-pointer ${
              category === 'all'
                ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-medium'
                : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <span>All Typologies</span>
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategory(cat.slug);
                setPage(1);
              }}
              className={`w-full flex items-center justify-between px-3 py-2 min-h-[40px] rounded-lg text-sm transition-colors cursor-pointer ${
                category === cat.slug
                  ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-medium'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span>{cat.name}</span>
              <span className="text-xs font-mono-tabular text-slate-400">{cat.plan_count ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label
          htmlFor="filter-plot-size"
          className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2"
        >
          Plot Size
        </label>
        <select
          id="filter-plot-size"
          value={plotSize}
          onChange={(e) => {
            setPlotSize(e.target.value);
            setPage(1);
          }}
          className="w-full min-h-[42px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
        >
          {PLOT_SIZE_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt === 'all' ? 'Any Plot Size' : `${opt} ft`}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="filter-facing"
          className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2"
        >
          Road Facing
        </label>
        <select
          id="filter-facing"
          value={facing}
          onChange={(e) => {
            setFacing(e.target.value);
            setPage(1);
          }}
          className="w-full min-h-[42px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
        >
          {FACING_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt === 'all' ? 'Any Direction' : `${opt} Facing`}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="filter-bedrooms"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2"
          >
            Bedrooms
          </label>
          <select
            id="filter-bedrooms"
            value={bedrooms}
            onChange={(e) => {
              setBedrooms(e.target.value);
              setPage(1);
            }}
            className="w-full min-h-[42px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
          >
            <option value="">Any</option>
            <option value="2">2 BHK</option>
            <option value="3">3 BHK</option>
            <option value="4">4+ BHK</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-floors"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2"
          >
            Floors
          </label>
          <select
            id="filter-floors"
            value={floors}
            onChange={(e) => {
              setFloors(e.target.value);
              setPage(1);
            }}
            className="w-full min-h-[42px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
          >
            <option value="">Any</option>
            <option value="1">1 Floor</option>
            <option value="2">2 Floors</option>
            <option value="3">3+ Floors</option>
          </select>
        </div>
      </div>

      <div>
        <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
          Plot Area (sq ft)
        </span>
        <div className="grid grid-cols-2 gap-3">
          <input
            type="number"
            placeholder="Min"
            value={minArea}
            onChange={(e) => {
              setMinArea(e.target.value);
              setPage(1);
            }}
            className="w-full min-h-[42px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 font-mono-tabular"
          />
          <input
            type="number"
            placeholder="Max"
            value={maxArea}
            onChange={(e) => {
              setMaxArea(e.target.value);
              setPage(1);
            }}
            className="w-full min-h-[42px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 font-mono-tabular"
          />
        </div>
      </div>

      <label className="flex items-center gap-3 min-h-[44px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer">
        <input
          type="checkbox"
          checked={vastuOnly}
          onChange={(e) => {
            setVastuOnly(e.target.checked);
            setPage(1);
          }}
          className="w-4 h-4 accent-[#0369A1] rounded"
        />
        <span className="text-sm font-medium text-slate-800 dark:text-slate-200">Vastu Compliant Only</span>
      </label>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={resetFilters}
          className="w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          Reset All Filters
        </button>
      )}
    </div>
  );

  return (
    <>
      <SeoHead
        title="House Plans Catalog – Free Floor Plans, PDFs & CAD | Sky Design Studio"
        description="Search and filter Vastu-compliant Indian house plans by plot size, facing, bedrooms, and floors. Download free images, PDF blueprints, and DWG/DXF CAD files."
        canonicalPath="/house-plans"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Page Header */}
        <div className="pb-8 border-b border-slate-200 dark:border-slate-800">
          <p className="text-xs font-medium uppercase tracking-wider text-sky-700 dark:text-sky-400">
            Architectural Library
          </p>
          <div className="mt-2 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-slate-900 dark:text-white">
                Downloadable House Plans
              </h1>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Every plan includes high-resolution exterior views, scaled PDF blueprints, and editable CAD drawings.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
              <div className="relative flex-1 sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search 30x40, duplex, courtyard..."
                  aria-label="Search house plans"
                  className="w-full min-h-[44px] pl-10 pr-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-600"
                />
              </div>

              <div className="flex items-center gap-3">
                <select
                  value={sort}
                  onChange={(e) => {
                    setSort(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Sort house plans"
                  className="min-h-[44px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="newest">Sort: Featured &amp; Newest</option>
                  <option value="most_downloaded">Sort: Most Downloaded</option>
                  <option value="area_asc">Sort: Area (Low to High)</option>
                  <option value="area_desc">Sort: Area (High to Low)</option>
                </select>

                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen((o) => !o)}
                  className="lg:hidden inline-flex items-center gap-2 px-4 min-h-[44px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium text-slate-800 dark:text-slate-200"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  Filters
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Filter Drawer */}
        {mobileFiltersOpen && (
          <div className="lg:hidden my-6 p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Filter Plans</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-2 text-slate-500"
                aria-label="Close filters"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {filterControls}
          </div>
        )}

        <div className="pt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Desktop Sidebar Filters */}
          <aside className="hidden lg:block lg:col-span-3">
            <div className="sticky top-24 p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              {filterControls}
            </div>
          </aside>

          {/* Plans Grid */}
          <div className="lg:col-span-9">
            <div className="flex items-center justify-between mb-5 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono-tabular">
                Showing {plans.length} of {total} house {total === 1 ? 'plan' : 'plans'}
              </span>
            </div>

            {error ? (
              <div className="p-8 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 text-center">
                <p className="text-sm text-rose-700 dark:text-rose-300">{error}</p>
              </div>
            ) : loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <SkeletonCard key={i} />
                ))}
              </div>
            ) : plans.length === 0 ? (
              <div className="p-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center">
                <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
                  No matching house plans found
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                  Try widening your plot area range or clearing one of the active filters. Need a unique layout? Our
                  architects can design one for your exact site.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-5 py-2.5 min-h-[44px] rounded-lg bg-[#0369A1] text-white text-sm font-medium cursor-pointer"
                  >
                    Clear Filters
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                  {plans.map((plan) => (
                    <PlanCard key={plan.id} plan={plan} />
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="mt-10 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 px-4 min-h-[44px] rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      Prev
                    </button>
                    <span className="px-4 text-xs font-mono-tabular text-slate-600 dark:text-slate-300">
                      Page {page} of {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="inline-flex items-center gap-1 px-4 min-h-[44px] rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium disabled:opacity-40 cursor-pointer"
                    >
                      Next
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

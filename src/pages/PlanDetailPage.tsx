import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  FileCode2,
  FileText,
  Heart,
  Image as ImageIcon,
  Maximize2,
  Share2,
  X,
} from 'lucide-react';
import { PlanCard } from '../components/PlanCard';
import { SeoHead } from '../components/SeoHead';
import { useApp } from '../context/AppContext';
import type { HousePlan } from '../types';

function formatBytes(bytes?: number): string {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function PlanDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, wishlistIds, toggleWishlist, notify } = useApp();

  const [plan, setPlan] = useState<HousePlan | null>(null);
  const [related, setRelated] = useState<HousePlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [downloadingType, setDownloadingType] = useState<'image' | 'pdf' | 'cad' | null>(null);
  const touchStartX = useRef<number | null>(null);
  const autoTriggeredRef = useRef(false);

  useEffect(() => {
    setLoading(true);
    setError('');
    setActiveIndex(0);
    autoTriggeredRef.current = false;

    fetch(`/api/plans/${slug}`, { credentials: 'include' })
      .then((r) => {
        if (!r.ok) throw new Error('Plan not found');
        return r.json();
      })
      .then((data) => {
        setPlan(data.plan);
        setRelated(data.related || []);
      })
      .catch(() => setError('This house plan could not be found.'))
      .finally(() => setLoading(false));
  }, [slug]);

  const executeDownload = async (fileType: 'image' | 'pdf' | 'cad', currentPlan: HousePlan) => {
    setDownloadingType(fileType);
    try {
      const resp = await fetch('/api/downloads/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ planId: currentPlan.id, fileType }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        notify.error(data.error || 'Could not start download.');
        return;
      }

      // Trigger immediate browser download using short-lived signed URL
      const anchor = document.createElement('a');
      anchor.href = data.signedUrl;
      anchor.download = '';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      setPlan((prev) => (prev ? { ...prev, download_count: prev.download_count + 1 } : prev));
      notify.success(`Downloading ${fileType.toUpperCase()} file...`);
    } catch {
      notify.error('Network error while preparing your secure download.');
    } finally {
      setDownloadingType(null);
    }
  };

  // Auto-trigger requested download when returning from Login
  useEffect(() => {
    const autoType = searchParams.get('autoDownload') as 'image' | 'pdf' | 'cad' | null;
    if (plan && user && autoType && ['image', 'pdf', 'cad'].includes(autoType) && !autoTriggeredRef.current) {
      autoTriggeredRef.current = true;
      searchParams.delete('autoDownload');
      setSearchParams(searchParams, { replace: true });
      executeDownload(autoType, plan);
    }
  }, [plan, user, searchParams]);

  // Lightbox keyboard handling
  useEffect(() => {
    if (!lightboxOpen || !plan?.images?.length) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight') setActiveIndex((i) => (i + 1) % plan.images!.length);
      if (e.key === 'ArrowLeft') setActiveIndex((i) => (i - 1 + plan.images!.length) % plan.images!.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen, plan]);

  const handleDownloadClick = (fileType: 'image' | 'pdf' | 'cad') => {
    if (!plan) return;
    if (!user) {
      const returnPath = `/house-plans/${plan.slug}?autoDownload=${fileType}`;
      navigate(`/login?redirect=${encodeURIComponent(returnPath)}`);
      return;
    }
    executeDownload(fileType, plan);
  };

  const handleShare = async () => {
    if (!plan) return;
    const shareUrl = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: plan.title, url: shareUrl });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        notify.success('Plan link copied to clipboard.');
      }
    } catch {
      // ignore user-cancelled share dialog
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-pulse">
        <div className="h-5 w-48 bg-slate-200 dark:bg-slate-800 rounded mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 aspect-[4/3] bg-slate-200 dark:bg-slate-800 rounded-2xl" />
          <div className="lg:col-span-5 space-y-4">
            <div className="h-8 w-3/4 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-24 w-full bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-12 w-full bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-12 w-full bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-12 w-full bg-slate-200 dark:bg-slate-800 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !plan) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold text-slate-900 dark:text-white">House Plan Not Found</h1>
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">{error}</p>
        <Link
          to="/house-plans"
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg bg-[#0369A1] text-white text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to House Plans
        </Link>
      </div>
    );
  }

  const images = plan.images && plan.images.length > 0 ? plan.images : [];
  const currentImg = images[activeIndex] || images[0];
  const isSaved = wishlistIds.includes(plan.id);
  const fileMap = new Map((plan.files || []).map((f) => [f.file_type, f]));

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || images.length < 2) return;
    const diff = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(diff) > 45) {
      if (diff < 0) setActiveIndex((i) => (i + 1) % images.length);
      else setActiveIndex((i) => (i - 1 + images.length) % images.length);
    }
    touchStartX.current = null;
  };

  return (
    <>
      <SeoHead
        title={`${plan.title} (${plan.plot_size}) – Free CAD & PDF | Sky Design Studio`}
        description={`${plan.plot_size} ${plan.facing} facing ${plan.category_name} house plan (${plan.built_up_area_sqft} sq ft built-up). Download free elevation image, PDF blueprint, and DWG CAD file.`}
        canonicalPath={`/house-plans/${plan.slug}`}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: plan.title,
          description: plan.description,
          category: plan.category_name,
          offers: {
            '@type': 'Offer',
            price: String(plan.price_inr),
            priceCurrency: 'INR',
            availability: 'https://schema.org/InStock',
          },
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        <Link
          to="/house-plans"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-sky-700 dark:hover:text-sky-400 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          All House Plans
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Column: Interactive Gallery + Swipe + Lightbox */}
          <div className="lg:col-span-7 space-y-4">
            <div
              onTouchStart={onTouchStart}
              onTouchEnd={onTouchEnd}
              className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 group"
            >
              {currentImg ? (
                <img
                  src={currentImg.webp_url}
                  alt={currentImg.alt_text}
                  referrerPolicy="no-referrer"
                  onClick={() => setLightboxOpen(true)}
                  className="w-full h-full object-cover cursor-zoom-in"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">
                  No preview available
                </div>
              )}

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous image"
                    onClick={() => setActiveIndex((i) => (i - 1 + images.length) % images.length)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/90 dark:bg-slate-900/90 text-slate-900 dark:text-white flex items-center justify-center shadow-sm hover:bg-white cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next image"
                    onClick={() => setActiveIndex((i) => (i + 1) % images.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/90 dark:bg-slate-900/90 text-slate-900 dark:text-white flex items-center justify-center shadow-sm hover:bg-white cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}

              {currentImg && (
                <button
                  type="button"
                  aria-label="Open full-screen zoom"
                  onClick={() => setLightboxOpen(true)}
                  className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg bg-slate-950/75 text-white text-xs font-medium backdrop-blur-sm hover:bg-slate-950 cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  Zoom
                </button>
              )}
            </div>

            {images.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
                {images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={`aspect-[4/3] rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                      idx === activeIndex
                        ? 'border-[#0369A1] dark:border-sky-400'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={img.thumb_url}
                      alt={img.alt_text}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Description & Architectural Notes */}
            <div className="pt-6 border-t border-slate-200 dark:border-slate-800">
              <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
                Architectural Overview
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {plan.description}
              </p>
            </div>
          </div>

          {/* Right Column: Contiguous Purchase / Download Module & Specs */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
            <div className="p-6 sm:p-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span className="text-sky-700 dark:text-sky-400">{plan.category_name}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">{plan.plot_size}</span>
                  {plan.vastu_compliant === 1 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Vastu Compliant</span>
                    </>
                  )}
                </div>

                <span className="text-xs font-bold tracking-wider uppercase text-emerald-700 dark:text-emerald-400">
                  {plan.price_inr === 0 ? 'FREE' : `₹${plan.price_inr.toLocaleString('en-IN')}`}
                </span>
              </div>

              <h1 className="mt-3 font-display text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white leading-snug">
                {plan.title}
              </h1>

              <div className="mt-4 flex items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400 pb-5 border-b border-slate-100 dark:border-slate-800">
                <span className="inline-flex items-center gap-1.5 font-mono-tabular">
                  <Download className="w-3.5 h-3.5 text-sky-600" />
                  {plan.download_count.toLocaleString('en-IN')} total downloads
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleWishlist(plan.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 hover:border-sky-500 text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`} />
                    <span>{isSaved ? 'Saved' : 'Save'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleShare}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 hover:border-sky-500 text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share</span>
                  </button>
                </div>
              </div>

              {/* THREE Clearly Separated Download Buttons */}
              <div className="mt-5 space-y-3">
                <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  {user
                    ? 'Select a file format below to download immediately:'
                    : 'Sign in with a free account to unlock immediate downloads:'}
                </p>

                <button
                  type="button"
                  disabled={!fileMap.has('image') || downloadingType === 'image'}
                  onClick={() => handleDownloadClick('image')}
                  className="w-full flex items-center justify-between px-4 py-3 min-h-[48px] rounded-xl bg-[#0369A1] hover:bg-[#0EA5E9] disabled:opacity-50 text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <ImageIcon className="w-4 h-4 shrink-0" />
                    <span>{downloadingType === 'image' ? 'Preparing Image...' : 'Download Image'}</span>
                  </span>
                  <span className="text-xs font-mono-tabular opacity-90">
                    JPG · {formatBytes(fileMap.get('image')?.file_size_bytes)}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={!fileMap.has('pdf') || downloadingType === 'pdf'}
                  onClick={() => handleDownloadClick('pdf')}
                  className="w-full flex items-center justify-between px-4 py-3 min-h-[48px] rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-50 text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <FileText className="w-4 h-4 shrink-0 text-amber-400" />
                    <span>{downloadingType === 'pdf' ? 'Preparing PDF...' : 'Download PDF'}</span>
                  </span>
                  <span className="text-xs font-mono-tabular opacity-80">
                    PDF · {formatBytes(fileMap.get('pdf')?.file_size_bytes)}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={!fileMap.has('cad') || downloadingType === 'cad'}
                  onClick={() => handleDownloadClick('cad')}
                  className="w-full flex items-center justify-between px-4 py-3 min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-sky-600 dark:hover:border-sky-400 disabled:opacity-50 text-slate-900 dark:text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <FileCode2 className="w-4 h-4 shrink-0 text-sky-600 dark:text-sky-400" />
                    <span>{downloadingType === 'cad' ? 'Preparing CAD...' : 'Download CAD (DWG)'}</span>
                  </span>
                  <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                    DWG/DXF · {formatBytes(fileMap.get('cad')?.file_size_bytes)}
                  </span>
                </button>
              </div>

              {/* Specifications Table */}
              <div className="mt-7 pt-6 border-t border-slate-100 dark:border-slate-800">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
                  Technical Specifications
                </h2>
                <dl className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-slate-500 dark:text-slate-400">Plot Dimensions</dt>
                    <dd className="font-medium font-mono-tabular text-slate-900 dark:text-slate-100">{plan.plot_size}</dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-slate-500 dark:text-slate-400">Plot Area</dt>
                    <dd className="font-medium font-mono-tabular text-slate-900 dark:text-slate-100">
                      {plan.plot_area_sqft.toLocaleString('en-IN')} sq ft
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-slate-500 dark:text-slate-400">Built-up Area</dt>
                    <dd className="font-medium font-mono-tabular text-slate-900 dark:text-slate-100">
                      {plan.built_up_area_sqft.toLocaleString('en-IN')} sq ft
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-slate-500 dark:text-slate-400">Floors</dt>
                    <dd className="font-medium font-mono-tabular text-slate-900 dark:text-slate-100">
                      {plan.floors} {plan.floors === 1 ? 'Floor' : 'Floors'}
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-slate-500 dark:text-slate-400">Bedrooms / Bathrooms</dt>
                    <dd className="font-medium font-mono-tabular text-slate-900 dark:text-slate-100">
                      {plan.bedrooms} Bed · {plan.bathrooms} Bath
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-slate-500 dark:text-slate-400">Road Facing</dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100">{plan.facing}</dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-slate-500 dark:text-slate-400">Vastu Compliant</dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100">
                      {plan.vastu_compliant === 1 ? 'Yes' : 'No (Modern Non-Vastu)'}
                    </dd>
                  </div>
                  {plan.estimated_cost && (
                    <div className="py-2.5 flex justify-between gap-4">
                      <dt className="text-slate-500 dark:text-slate-400">Est. Construction Cost</dt>
                      <dd className="font-medium font-mono-tabular text-slate-900 dark:text-slate-100">
                        {plan.estimated_cost}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>
            </div>

            <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">Need modifications to this layout?</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  We adapt any plan to your exact site dimensions.
                </p>
              </div>
              <Link
                to="/contact?type=custom_plan"
                className="px-4 py-2 min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-900 dark:text-white whitespace-nowrap hover:border-sky-500"
              >
                Customize Plan
              </Link>
            </div>
          </div>
        </div>

        {/* Related Plans */}
        {related.length > 0 && (
          <section className="mt-16 pt-12 border-t border-slate-200 dark:border-slate-800">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white mb-8">
              Related {plan.category_name} House Plans
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {related.map((item) => (
                <PlanCard key={item.id} plan={item} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Lightbox Modal */}
      {lightboxOpen && currentImg && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/95 flex flex-col items-center justify-center p-4"
        >
          <button
            type="button"
            aria-label="Close lightbox"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <img
            src={currentImg.webp_url}
            alt={currentImg.alt_text}
            className="max-h-[82vh] max-w-full object-contain rounded-lg"
          />

          {images.length > 1 && (
            <div className="mt-4 flex items-center gap-4 text-white text-xs font-mono-tabular">
              <button
                type="button"
                onClick={() => setActiveIndex((i) => (i - 1 + images.length) % images.length)}
                className="px-3 py-2 min-h-[40px] rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                Previous
              </button>
              <span>
                {activeIndex + 1} / {images.length}
              </span>
              <button
                type="button"
                onClick={() => setActiveIndex((i) => (i + 1) % images.length)}
                className="px-3 py-2 min-h-[40px] rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}

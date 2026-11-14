import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Heart, Compass } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { HousePlan } from '../types';

export function PlanCard({ plan }: { plan: HousePlan }) {
  const { wishlistIds, toggleWishlist } = useApp();
  const [imgError, setImgError] = useState(false);
  const isSaved = wishlistIds.includes(plan.id);
  const imageSrc = plan.cover_thumb || plan.cover_webp || '';

  return (
    <article className="group flex flex-col bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
        <Link to={`/house-plans/${plan.slug}`} className="block w-full h-full">
          {imageSrc && !imgError ? (
            <img
              src={imageSrc}
              alt={`${plan.title} — ${plan.plot_size} ${plan.facing} facing architectural elevation`}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-sky-50 dark:from-slate-800 dark:to-slate-900 p-6 text-center">
              <Compass className="w-8 h-8 text-sky-600 dark:text-sky-400 mb-2" />
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300 line-clamp-2">
                {plan.title}
              </span>
            </div>
          )}
        </Link>

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(plan.id);
          }}
          aria-label={isSaved ? 'Remove plan from wishlist' : 'Save plan to wishlist'}
          className="absolute top-3 right-3 w-11 h-11 rounded-lg bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm border border-slate-200/80 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:text-sky-600 dark:hover:text-sky-400 transition-colors cursor-pointer"
        >
          <Heart className={`w-4 h-4 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`} />
        </button>
      </div>

      <div className="flex flex-col flex-1 p-5">
        {/* Zero-pill unboxed metadata */}
        <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-xs font-medium text-slate-500 dark:text-slate-400">
          <span className="text-sky-700 dark:text-sky-400">{plan.category_name}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">{plan.plot_size}</span>
          <span aria-hidden="true">·</span>
          <span>{plan.facing}</span>
          {plan.vastu_compliant === 1 && (
            <>
              <span aria-hidden="true">·</span>
              <span>Vastu</span>
            </>
          )}
        </div>

        <Link
          to={`/house-plans/${plan.slug}`}
          className="mt-2 text-base font-semibold text-slate-900 dark:text-slate-100 leading-snug group-hover:text-sky-700 dark:group-hover:text-sky-400 transition-colors line-clamp-2"
        >
          {plan.title}
        </Link>

        <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
          {plan.plot_area_sqft.toLocaleString('en-IN')} sq ft plot · {plan.floors} {plan.floors === 1 ? 'floor' : 'floors'}
        </div>

        <div className="mt-auto pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3 text-xs">
          <span className="font-semibold text-sky-700 dark:text-sky-400 whitespace-nowrap">
            {plan.price_inr === 0 ? 'Free Download' : `₹${plan.price_inr.toLocaleString('en-IN')}`}
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-mono-tabular whitespace-nowrap">
            <Download className="w-3.5 h-3.5" />
            {plan.download_count.toLocaleString('en-IN')}
          </span>
        </div>
      </div>
    </article>
  );
}

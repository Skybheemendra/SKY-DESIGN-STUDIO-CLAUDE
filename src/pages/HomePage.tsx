import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Check } from 'lucide-react';
import heroVillaImg from '../assets/images/hero_modern_villa_1794679221942.jpg';
import interiorShowcaseImg from '../assets/images/interior_living_showcase_1794679224880.jpg';
import { PlanCard } from '../components/PlanCard';
import { SeoHead } from '../components/SeoHead';
import { SkeletonCard } from '../components/SkeletonCard';
import type { Category, HousePlan } from '../types';

const TESTIMONIALS = [
  {
    quote:
      'We downloaded the 30x40 East-facing CAD file on a Sunday evening and handed it straight to our structural engineer on Monday morning. Saved us nearly four weeks of initial layout revisions.',
    author: 'Rajeshwari Kulkarni',
    role: 'Homeowner, Mysuru · Built 1,680 sq ft 3BHK',
  },
  {
    quote:
      'Cleanest layer discipline I have seen in open-access Indian house drawings. Wall thicknesses, door swings, and Vastu zones were immediately usable on site.',
    author: 'Vikramaditya Nair',
    role: 'Civil Contractor, Kochi · 14 Residential Projects',
  },
  {
    quote:
      'As an architecture student, studying how Sky Design Studio solves ventilation on narrow 20x40 urban plots gave me practical clarity no textbook matched.',
    author: 'Ananya Deshmukh',
    role: 'B.Arch Final Year, Pune',
  },
];

export function HomePage() {
  const [featuredPlans, setFeaturedPlans] = useState<HousePlan[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/plans?featured=true&limit=4').then((r) => r.json()),
      fetch('/api/categories').then((r) => r.json()),
    ])
      .then(([plansData, catsData]) => {
        setFeaturedPlans(plansData.items || []);
        setCategories(catsData.categories || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <SeoHead
        title="Sky Design Studio – Architecture, Interiors & Free House Plans"
        description="Explore modern Vastu-compliant Indian house plans by Sky Design Studio. Download high-resolution elevations, PDF blueprints, and DWG CAD files for free."
        canonicalPath="/"
      />

      {/* Hero Split Section */}
      <section className="border-b border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0B1120]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col justify-center py-2"
            >
              <p className="text-xs font-medium tracking-wider uppercase text-sky-700 dark:text-sky-400">
                Bengaluru Architecture &amp; Interior Practice
              </p>
              <h1 className="mt-4 font-display text-[clamp(2.25rem,4vw,3.5rem)] font-semibold leading-[1.12] tracking-tight text-[#0F172A] dark:text-white [text-wrap:balance]">
                Thoughtful Indian house plans, engineered for light and Vastu.
              </h1>
              <p className="mt-5 text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                Browse studio-crafted 2BHK, 3BHK, duplex, and courtyard villa layouts tailored to real Indian plot sizes.
                Sign in once to download high-resolution elevation images, scaled PDFs, and editable CAD drawings at zero
                cost.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/house-plans"
                  className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-lg bg-[#0369A1] hover:bg-[#0EA5E9] text-white text-sm font-medium transition-colors whitespace-nowrap"
                >
                  Browse House Plans
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-sky-600 dark:hover:border-sky-400 text-sm font-medium transition-colors whitespace-nowrap"
                >
                  Request Custom Plan
                </Link>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.99 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <div className="relative h-full min-h-[260px] lg:min-h-[420px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-800">
                <img
                  src={heroVillaImg}
                  alt="Contemporary Indian two-story modern courtyard villa designed by Sky Design Studio"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent p-6 text-white">
                  <p className="text-xs font-medium text-amber-300">Featured Residence</p>
                  <p className="mt-1 text-sm font-medium">
                    50×80 ft Cantilever Pavilion · Natural teak louvers &amp; courtyard daylighting
                  </p>
                </div>
              </div>
            </motion.div>
          </div>

          {/* 4-column studio capability strip */}
          <div className="mt-10 pt-8 border-t border-slate-200/80 dark:border-slate-800 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Included Deliverables</p>
              <p className="mt-1 text-base font-semibold text-slate-900 dark:text-white">Image + PDF + CAD</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Indian Plot Standards</p>
              <p className="mt-1 text-base font-semibold text-slate-900 dark:text-white font-mono-tabular">
                20×40 to 50×80 ft
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Plan Licensing</p>
              <p className="mt-1 text-base font-semibold text-sky-700 dark:text-sky-400">100% Free Access</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Community Verified</p>
              <p className="mt-1 text-base font-semibold text-slate-900 dark:text-white font-mono-tabular">
                2,400+ Downloads
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Plans Grid */}
      <section className="py-16 bg-white dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-sky-700 dark:text-sky-400">
                Curated Collection
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-slate-900 dark:text-white">
                Featured House Plans
              </h2>
            </div>
            <Link
              to="/house-plans"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-sky-700 dark:text-sky-400 hover:text-sky-600 whitespace-nowrap"
            >
              View all plans
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {loading
              ? Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
              : featuredPlans.map((plan) => <PlanCard key={plan.id} plan={plan} />)}
          </div>
        </div>
      </section>

      {/* Categories Directory */}
      <section className="py-16 bg-[#F8FAFC] dark:bg-[#0B1120] border-y border-slate-200/80 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-medium uppercase tracking-wider text-sky-700 dark:text-sky-400">
              Browse By Typology
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-slate-900 dark:text-white">
              Plans for every plot size &amp; family stage
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/house-plans?category=${cat.slug}`}
                className="group p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-sky-500 dark:hover:border-sky-500 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-white group-hover:text-sky-700 dark:group-hover:text-sky-400 transition-colors">
                      {cat.name}
                    </h3>
                    <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                      {cat.plan_count ?? 0} {(cat.plan_count ?? 0) === 1 ? 'plan' : 'plans'}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {cat.description}
                  </p>
                </div>
                <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 dark:text-sky-400">
                  Explore {cat.name}
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Us & How It Works */}
      <section className="py-16 bg-white dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6">
              <div className="aspect-[16/10] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
                <img
                  src={interiorShowcaseImg}
                  alt="Daylit double-height travertine and oak interior space by Sky Design Studio"
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  'Dimensioned for Indian municipal setback rules',
                  'Vastu-aligned kitchens, entrances & master suites',
                  'Clean AutoCAD DWG/DXF layers for site engineers',
                  'Private, secure instant file downloads',
                ].map((point) => (
                  <div key={point} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                    <Check className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6">
              <p className="text-xs font-medium uppercase tracking-wider text-sky-700 dark:text-sky-400">
                How It Works
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-slate-900 dark:text-white [text-wrap:balance]">
                From plot selection to site-ready CAD in three steps
              </h2>

              <div className="mt-8 divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
                <div className="py-5">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    01. Browse &amp; Filter by Your Plot
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Filter our catalog by plot dimensions (30×40, 40×60, 20×40), road facing, number of bedrooms, floors,
                    and Vastu compliance.
                  </p>
                </div>
                <div className="py-5">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    02. Create a Free Studio Account
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Sign up in seconds with email to unlock direct access to every drawing set and track your saved
                    wishlist and download history.
                  </p>
                </div>
                <div className="py-5">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    03. Download Image, PDF &amp; CAD Files
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Download the high-resolution elevation image, scaled PDF blueprint sheet, and editable CAD file via
                    verified, secure links.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Client Testimonials */}
      <section className="py-16 bg-[#F8FAFC] dark:bg-[#0B1120] border-t border-slate-200/80 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-medium uppercase tracking-wider text-sky-700 dark:text-sky-400">
              Field Feedback
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-slate-900 dark:text-white">
              Trusted by homeowners, contractors &amp; students across India
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((item) => (
              <blockquote
                key={item.author}
                className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between"
              >
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">“{item.quote}”</p>
                <footer className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{item.author}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{item.role}</p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* Custom Plan CTA Banner */}
      <section className="py-16 bg-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium uppercase tracking-wider text-amber-400">Bespoke Studio Commission</p>
            <h2 className="mt-2 font-display text-3xl font-semibold [text-wrap:balance]">
              Have an irregular plot or custom architectural brief?
            </h2>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              Our licensed architects and interior designers prepare tailored floor plans, 3D elevations, and full
              structural drawing packages for sites across India.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <Link
              to="/contact?type=custom_plan"
              className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-lg bg-[#0EA5E9] hover:bg-sky-400 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap"
            >
              Request Custom Plan
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/services"
              className="inline-flex items-center px-5 py-3 min-h-[44px] rounded-lg border border-slate-700 hover:border-slate-500 text-sm font-medium text-slate-200 transition-colors whitespace-nowrap"
            >
              Explore Services
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

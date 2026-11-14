import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import heroVillaImg from '../assets/images/hero_modern_villa_1794679221942.jpg';
import interiorImg from '../assets/images/interior_living_showcase_1794679224880.jpg';
import { SeoHead } from '../components/SeoHead';

export function AboutPage() {
  return (
    <>
      <SeoHead
        title="About Us – Architecture & Interior Practice | Sky Design Studio"
        description="Meet Sky Design Studio, a Bengaluru architecture and interior design practice creating climate-smart Indian homes and open-access floor plans."
        canonicalPath="/about"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="max-w-3xl">
          <p className="text-xs font-medium uppercase tracking-wider text-sky-700 dark:text-sky-400">
            About the Practice
          </p>
          <h1 className="mt-3 font-display text-4xl sm:text-5xl font-semibold text-slate-900 dark:text-white leading-tight [text-wrap:balance]">
            Making thoughtful residential architecture accessible across India.
          </h1>
          <p className="mt-5 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Founded in Bengaluru, Sky Design Studio is a multidisciplinary architecture and interior design firm. Alongside
            our bespoke residential and commercial commissions, we publish an open library of site-ready floor plans
            so homeowners, civil contractors, and architecture students can start every build on sound spatial proportions.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 aspect-[16/10] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
            <img
              src={heroVillaImg}
              alt="Sky Design Studio residential architecture project"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-5 aspect-[16/10] lg:aspect-auto rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
            <img
              src={interiorImg}
              alt="Sky Design Studio bespoke oak and travertine living interior"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="mt-14 pt-12 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-10">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              01. Climate &amp; Daylight First
            </h2>
            <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Every plan prioritizes cross-ventilation, recessed shading overhangs, and northern clerestory daylighting
              suited to tropical and semi-arid Indian climates.
            </p>
          </div>
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              02. Practical Vastu Geometry
            </h2>
            <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Rather than compromising circulation, our layouts integrate Vastu directional principles naturally into
              clean structural column grids that save steel and concrete.
            </p>
          </div>
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
              03. Contractor-Ready Drawings
            </h2>
            <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              All CAD and PDF deliverables follow crisp layer naming, clear room callouts, and realistic Indian setback
              norms for smooth municipal sanction and site execution.
            </p>
          </div>
        </div>

        <div className="mt-14 p-8 sm:p-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
              Explore our downloadable plan archive
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Browse 2BHK, 3BHK, 4BHK, duplex, villa, and boutique commercial floor plates.
            </p>
          </div>
          <Link
            to="/house-plans"
            className="inline-flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-lg bg-[#0369A1] hover:bg-[#0EA5E9] text-white text-sm font-medium whitespace-nowrap transition-colors"
          >
            Browse House Plans
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </>
  );
}

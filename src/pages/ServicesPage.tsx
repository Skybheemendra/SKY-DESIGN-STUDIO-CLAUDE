import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';

const SERVICES = [
  {
    index: '01.',
    title: 'Residential & Commercial Architecture',
    summary:
      'End-to-end architectural concept design, municipal sanction drawings, and Vastu-compliant spatial planning tailored to your plot orientation and local bylaws.',
    deliverables: [
      'Site zoning & solar orientation study',
      'Detailed floor plans with furniture layout',
      'Municipal approval drawing sets',
      'Window, door & material schedules',
    ],
  },
  {
    index: '02.',
    title: 'Interior Design & Bespoke Millwork',
    summary:
      'Warm, understated residential and commercial interiors balancing natural stone, timber, acoustic comfort, and custom modular joinery.',
    deliverables: [
      'Space planning & false ceiling lighting layouts',
      'Modular kitchen & wardrobe joinery details',
      'Material moodboards & finish specifications',
      'Electrical & plumbing point coordination',
    ],
  },
  {
    index: '03.',
    title: '3D Exterior Elevation & Visualization',
    summary:
      'Photorealistic daytime and twilight architectural renders so you can evaluate facade proportions, textures, and lighting before breaking ground.',
    deliverables: [
      'Two architectural facade design options',
      'High-resolution 3D exterior renders',
      'Compound wall, gate & landscape styling',
      'Color & cladding material specification',
    ],
  },
  {
    index: '04.',
    title: 'Structural & Working Drawings',
    summary:
      'Accurate RCC structural framing and MEP execution drawings engineered for economical construction and clear communication with site contractors.',
    deliverables: [
      'Centerline & column footing layouts',
      'Plinth beam, slab & reinforcement schedules',
      'Staircase & overhead tank structural details',
      'Plumbing, drainage & rainwater harvesting layouts',
    ],
  },
];

export function ServicesPage() {
  return (
    <>
      <SeoHead
        title="Architectural & Interior Services | Sky Design Studio"
        description="Residential architecture, interior design, 3D elevation rendering, and structural working drawings by Sky Design Studio in Bengaluru and across India."
        canonicalPath="/services"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="max-w-3xl pb-10 border-b border-slate-200 dark:border-slate-800">
          <p className="text-xs font-medium uppercase tracking-wider text-sky-700 dark:text-sky-400">
            Studio Capabilities
          </p>
          <h1 className="mt-3 font-display text-4xl sm:text-5xl font-semibold text-slate-900 dark:text-white leading-tight [text-wrap:balance]">
            Architecture, interiors, and engineering under one roof.
          </h1>
          <p className="mt-4 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Whether you need a custom plan adapted from our free library or complete design consultancy for a new
            residence, our team delivers build-ready clarity at every stage.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-8">
          {SERVICES.map((svc) => (
            <div
              key={svc.title}
              className="p-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between"
            >
              <div>
                <p className="text-sm font-mono-tabular font-semibold text-sky-700 dark:text-sky-400">{svc.index}</p>
                <h2 className="mt-2 font-display text-2xl font-semibold text-slate-900 dark:text-white">
                  {svc.title}
                </h2>
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{svc.summary}</p>
                <ul className="mt-6 space-y-2.5">
                  {svc.deliverables.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                      <Check className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 pt-5 border-t border-slate-100 dark:border-slate-800">
                <Link
                  to="/contact?type=custom_plan"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-sky-700 dark:text-sky-400 hover:text-sky-600"
                >
                  Discuss this service
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

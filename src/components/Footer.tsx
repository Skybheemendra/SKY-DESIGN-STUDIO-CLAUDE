import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Sun, Moon } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function Footer() {
  const { darkMode, toggleDarkMode } = useApp();

  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <Link to="/" className="font-display text-xl font-semibold text-white">
              Sky Design Studio
            </Link>
            <p className="mt-3 text-sm text-slate-400 leading-relaxed max-w-xs">
              Architecture &amp; Interior Design practice crafting climate-responsive Indian residences and Vastu-ready
              downloadable floor plans.
            </p>
            <button
              type="button"
              onClick={toggleDarkMode}
              className="mt-5 inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-700 bg-slate-800/70 text-xs font-medium text-slate-200 hover:border-sky-500 transition-colors cursor-pointer"
            >
              {darkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-sky-400" />}
              {darkMode ? 'Light Appearance' : 'Dark Appearance'}
            </button>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white tracking-wide">Studio</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/house-plans" className="text-slate-400 hover:text-sky-400 transition-colors">
                  Browse House Plans
                </Link>
              </li>
              <li>
                <Link to="/services" className="text-slate-400 hover:text-sky-400 transition-colors">
                  Architecture &amp; Interiors
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-slate-400 hover:text-sky-400 transition-colors">
                  About the Practice
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-slate-400 hover:text-sky-400 transition-colors">
                  Request Custom Plan
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white tracking-wide">Plan Categories</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/house-plans?category=2bhk" className="text-slate-400 hover:text-sky-400 transition-colors">
                  2BHK Compact Homes
                </Link>
              </li>
              <li>
                <Link to="/house-plans?category=3bhk" className="text-slate-400 hover:text-sky-400 transition-colors">
                  3BHK Vastu Layouts
                </Link>
              </li>
              <li>
                <Link to="/house-plans?category=duplex" className="text-slate-400 hover:text-sky-400 transition-colors">
                  Urban Duplex Plans
                </Link>
              </li>
              <li>
                <Link to="/house-plans?category=villa" className="text-slate-400 hover:text-sky-400 transition-colors">
                  Courtyard Villas
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white tracking-wide">Studio Contact</h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                <span>402 Horizon Crest, Indiranagar 100 Feet Road, Bengaluru 560038</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-sky-400 shrink-0" />
                <a href="tel:+919820451120" className="hover:text-white transition-colors font-mono-tabular">
                  +91 98204 51120
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-sky-400 shrink-0" />
                <a href="mailto:studio@skydesignstudio.in" className="hover:text-white transition-colors">
                  studio@skydesignstudio.in
                </a>
              </li>
            </ul>
            <div className="mt-4 flex items-center gap-4 text-xs font-medium text-slate-400">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                className="hover:text-sky-400 transition-colors"
              >
                Instagram
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                className="hover:text-sky-400 transition-colors"
              >
                LinkedIn
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noreferrer"
                className="hover:text-sky-400 transition-colors"
              >
                YouTube
              </a>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Sky Design Studio. All architectural drawings licensed for personal construction.</p>
          <div className="flex items-center gap-4">
            <a href="/sitemap.xml" className="hover:text-slate-300 transition-colors">
              Sitemap
            </a>
            <Link to="/contact" className="hover:text-slate-300 transition-colors">
              Consultation Terms
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

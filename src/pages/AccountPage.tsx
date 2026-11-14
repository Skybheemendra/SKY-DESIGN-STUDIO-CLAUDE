import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Download, Heart, ShieldCheck, MailWarning } from 'lucide-react';
import { PlanCard } from '../components/PlanCard';
import { SeoHead } from '../components/SeoHead';
import { useApp } from '../context/AppContext';
import type { DownloadHistoryItem, HousePlan } from '../types';

export function AccountPage() {
  const { user, loadingAuth, refreshAuth, notify } = useApp();

  const [tab, setTab] = useState<'downloads' | 'wishlist' | 'profile'>('downloads');
  const [history, setHistory] = useState<DownloadHistoryItem[]>([]);
  const [wishlist, setWishlist] = useState<HousePlan[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [verifyLink, setVerifyLink] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setPhone(user.phone || '');
    setCity(user.city || '');

    setLoadingData(true);
    Promise.all([
      fetch('/api/downloads/history', { credentials: 'include' }).then((r) => r.json()),
      fetch('/api/wishlist', { credentials: 'include' }).then((r) => r.json()),
    ])
      .then(([histData, wishData]) => {
        setHistory(histData.history || []);
        setWishlist(wishData.items || []);
      })
      .catch(() => {})
      .finally(() => setLoadingData(false));
  }, [user]);

  if (loadingAuth) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16">
        <div className="h-8 w-48 bg-slate-200 dark:bg-slate-800 rounded animate-pulse" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login?redirect=/account" replace />;
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const resp = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name, phone, city }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        notify.error(data.error || 'Failed to update profile.');
        return;
      }
      await refreshAuth();
      notify.success('Profile updated.');
    } catch {
      notify.error('Network error.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleResendVerification = async () => {
    const resp = await fetch('/api/auth/resend-verification', {
      method: 'POST',
      credentials: 'include',
    });
    const data = await resp.json();
    if (data.verificationUrl) {
      setVerifyLink(data.verificationUrl);
      notify.info('Verification link generated below.');
    }
  };

  return (
    <>
      <SeoHead
        title="My Account | Sky Design Studio"
        description="Manage your Sky Design Studio profile, saved wishlist plans, and drawing download history."
        canonicalPath="/account"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
        <div className="pb-8 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-sky-700 dark:text-sky-400">
              Customer Workspace
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold text-slate-900 dark:text-white">
              Welcome, {user.name}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 flex items-center gap-2">
              <span>{user.email}</span>
              <span aria-hidden="true">·</span>
              {user.email_verified === 1 ? (
                <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Verified
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                  <MailWarning className="w-3.5 h-3.5" />
                  Unverified
                </span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 self-start">
            <button
              type="button"
              onClick={() => setTab('downloads')}
              className={`px-4 py-2 min-h-[40px] rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'downloads'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Download History ({history.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('wishlist')}
              className={`px-4 py-2 min-h-[40px] rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'wishlist'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Saved Plans ({wishlist.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('profile')}
              className={`px-4 py-2 min-h-[40px] rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'profile'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Profile
            </button>
          </div>
        </div>

        {user.email_verified === 0 && (
          <div className="mt-6 p-4 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
            <span className="text-amber-900 dark:text-amber-200">
              Please verify your email address to keep your studio account secured.
            </span>
            <div className="flex items-center gap-3">
              {verifyLink ? (
                <Link
                  to={verifyLink}
                  className="px-4 py-2 rounded-lg bg-amber-600 text-white text-xs font-medium whitespace-nowrap"
                >
                  Complete Verification
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={handleResendVerification}
                  className="px-4 py-2 rounded-lg border border-amber-400 text-amber-900 dark:text-amber-200 text-xs font-medium whitespace-nowrap cursor-pointer"
                >
                  Generate Verification Link
                </button>
              )}
            </div>
          </div>
        )}

        <div className="mt-8">
          {tab === 'downloads' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              {loadingData ? (
                <div className="p-8 text-sm text-slate-500">Loading download history...</div>
              ) : history.length === 0 ? (
                <div className="p-12 text-center">
                  <Download className="w-8 h-8 text-slate-400 mx-auto mb-3" />
                  <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                    No downloads yet
                  </h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Browse our house plans and download any image, PDF blueprint, or CAD file for free.
                  </p>
                  <Link
                    to="/house-plans"
                    className="mt-5 inline-flex items-center px-5 py-2.5 min-h-[44px] rounded-lg bg-[#0369A1] text-white text-sm font-medium"
                  >
                    Browse House Plans
                  </Link>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="py-3.5 px-5">House Plan</th>
                        <th className="py-3.5 px-4">Category</th>
                        <th className="py-3.5 px-4">Format</th>
                        <th className="py-3.5 px-4">Downloaded</th>
                        <th className="py-3.5 px-5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {history.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                          <td className="py-3.5 px-5">
                            <div className="flex items-center gap-3">
                              {item.cover_thumb && (
                                <img
                                  src={item.cover_thumb}
                                  alt={item.plan_title}
                                  className="w-12 h-9 rounded object-cover shrink-0 bg-slate-200"
                                />
                              )}
                              <div>
                                <p className="font-medium text-slate-900 dark:text-white">{item.plan_title}</p>
                                <p className="text-xs font-mono-tabular text-slate-500">{item.plot_size}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">{item.category_name}</td>
                          <td className="py-3.5 px-4 font-mono-tabular uppercase text-xs font-semibold text-sky-700 dark:text-sky-400">
                            {item.file_type}
                          </td>
                          <td className="py-3.5 px-4 font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                            {new Date(item.downloaded_at + 'Z').toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            <Link
                              to={`/house-plans/${item.plan_slug}`}
                              className="text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline whitespace-nowrap"
                            >
                              View Plan
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === 'wishlist' && (
            <div>
              {wishlist.length === 0 ? (
                <div className="p-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center">
                  <Heart className="w-8 h-8 text-slate-400 mx-auto mb-3" />
                  <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                    Your wishlist is empty
                  </h2>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Click the heart icon on any house plan card to save layouts for later comparison.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {wishlist.map((plan) => (
                    <PlanCard key={plan.id} plan={plan} />
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'profile' && (
            <div className="max-w-lg p-6 sm:p-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white mb-5">
                Profile Details
              </h2>
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-6 py-2.5 min-h-[44px] rounded-lg bg-[#0369A1] hover:bg-[#0EA5E9] text-white text-sm font-medium cursor-pointer"
                >
                  {savingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

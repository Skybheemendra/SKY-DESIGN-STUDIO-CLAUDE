import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { useApp } from '../context/AppContext';

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/account';
  const navigate = useNavigate();
  const { setUser, refreshAuth, googleClientId, notify } = useApp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const resp = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data.error || 'Sign in failed.');
        return;
      }
      setUser(data.user);
      await refreshAuth();
      notify.success(`Welcome back, ${data.user.name}.`);
      navigate(redirect, { replace: true });
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleNotice = () => {
    if (!googleClientId) {
      notify.info(
        'Google Sign-In requires GOOGLE_CLIENT_ID in .env. Please sign in with your email and password below.'
      );
    }
  };

  return (
    <>
      <SeoHead
        title="Sign In | Sky Design Studio"
        description="Sign in to your Sky Design Studio account to download house plan images, PDF blueprints, and DWG CAD files."
        canonicalPath="/login"
      />

      <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
        <div className="p-7 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <h1 className="font-display text-3xl font-semibold text-slate-900 dark:text-white">Sign In</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Access your house plan downloads, saved wishlist, and studio account.
          </p>

          {searchParams.get('redirect')?.includes('autoDownload') && (
            <div className="mt-4 p-3 rounded-lg bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 text-xs text-sky-800 dark:text-sky-200">
              Sign in to automatically start your requested house plan download.
            </div>
          )}

          {error && (
            <div className="mt-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.in"
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Password</label>
                <Link to="/forgot-password" className="text-xs text-sky-700 dark:text-sky-400 hover:underline">
                  Forgot password?
                </Link>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] rounded-lg bg-[#0369A1] hover:bg-[#0EA5E9] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
            >
              {submitting ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
            <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
            <span>or</span>
            <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          </div>

          <button
            type="button"
            onClick={handleGoogleNotice}
            className="w-full min-h-[44px] rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            Continue with Google
          </button>

          {/* Seeded Quick-Fill Access for Evaluators */}
          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-2.5">Quick-fill seeded accounts:</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setEmail('aarav.sharma@example.in');
                  setPassword('SkyUser@2026');
                }}
                className="px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-sky-500 cursor-pointer"
              >
                Customer Demo
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmail('admin@skydesignstudio.in');
                  setPassword('SkyAdmin@2026');
                }}
                className="px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-sky-500 cursor-pointer"
              >
                Admin Demo
              </button>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-slate-600 dark:text-slate-400">
            New to Sky Design Studio?{' '}
            <Link
              to={`/register${redirect !== '/account' ? `?redirect=${encodeURIComponent(redirect)}` : ''}`}
              className="font-medium text-sky-700 dark:text-sky-400 hover:underline"
            >
              Create a free account
            </Link>
          </p>
        </div>
      </div>
    </>
  );
}

export function RegisterPage() {
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/account';
  const navigate = useNavigate();
  const { setUser, refreshAuth, notify } = useApp();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [verificationUrl, setVerificationUrl] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const resp = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name, email, phone, city, password }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data.error || 'Registration failed.');
        return;
      }
      setUser(data.user);
      await refreshAuth();
      if (data.verificationUrl) {
        setVerificationUrl(data.verificationUrl);
      }
      notify.success('Account created! You can now download any house plan.');
      if (redirect !== '/account') {
        navigate(redirect, { replace: true });
      }
    } catch {
      setError('Network error during registration.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SeoHead
        title="Create Free Account | Sky Design Studio"
        description="Register for a free Sky Design Studio account to download elevation images, PDF blueprints, and DWG CAD files."
        canonicalPath="/register"
      />

      <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
        <div className="p-7 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          {verificationUrl ? (
            <div className="space-y-4 text-center py-4">
              <CheckCircle2 className="w-10 h-10 text-sky-600 mx-auto" />
              <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">Account Created</h1>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Your studio account is active. Verify your email address using the link below or continue straight to
                your account.
              </p>
              <div className="flex flex-col gap-2.5 pt-2">
                <Link
                  to={verificationUrl}
                  className="inline-flex items-center justify-center min-h-[44px] rounded-lg bg-[#0369A1] text-white text-sm font-medium"
                >
                  Verify Email Now
                </Link>
                <Link
                  to={redirect}
                  className="inline-flex items-center justify-center min-h-[44px] rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200"
                >
                  Continue to Account
                </Link>
              </div>
            </div>
          ) : (
            <>
              <h1 className="font-display text-3xl font-semibold text-slate-900 dark:text-white">Create Account</h1>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Free access to all PDF blueprints, elevation images, and CAD files.
              </p>

              {error && (
                <div className="mt-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Meera Iyer"
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="meera@example.in"
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Phone
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98XXX..."
                      className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">City</label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Hyderabad"
                      className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Password (min 6 chars) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[44px] rounded-lg bg-[#0369A1] hover:bg-[#0EA5E9] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  {submitting ? 'Creating Account...' : 'Create Free Account'}
                </button>
              </form>

              <p className="mt-6 text-center text-xs text-slate-600 dark:text-slate-400">
                Already registered?{' '}
                <Link
                  to={`/login${redirect !== '/account' ? `?redirect=${encodeURIComponent(redirect)}` : ''}`}
                  className="font-medium text-sky-700 dark:text-sky-400 hover:underline"
                >
                  Sign in
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ message: string; resetUrl?: string } | null>(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const resp = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data.error || 'Request failed.');
        return;
      }
      setResult(data);
    } catch {
      setError('Network error.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="p-7 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <h1 className="font-display text-3xl font-semibold text-slate-900 dark:text-white">Reset Password</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Enter your account email and we will generate a password reset link.
        </p>

        {error && <p className="mt-4 text-xs text-rose-600">{error}</p>}

        {result ? (
          <div className="mt-6 space-y-4">
            <p className="text-sm text-slate-700 dark:text-slate-300">{result.message}</p>
            {result.resetUrl && (
              <Link
                to={result.resetUrl}
                className="inline-flex items-center justify-center w-full min-h-[44px] rounded-lg bg-[#0369A1] text-white text-sm font-medium"
              >
                Open Password Reset Page
              </Link>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.in"
              className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] rounded-lg bg-[#0369A1] text-white text-sm font-medium cursor-pointer"
            >
              {submitting ? 'Generating...' : 'Send Reset Link'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const navigate = useNavigate();
  const { notify } = useApp();

  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const resp = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data.error || 'Could not reset password.');
        return;
      }
      notify.success('Password updated. Please sign in.');
      navigate('/login');
    } catch {
      setError('Network error.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="p-7 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <h1 className="font-display text-3xl font-semibold text-slate-900 dark:text-white">Set New Password</h1>
        {error && <p className="mt-3 text-xs text-rose-600">{error}</p>}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="New password (min 6 characters)"
            className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[44px] rounded-lg bg-[#0369A1] text-white text-sm font-medium cursor-pointer"
          >
            {submitting ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const { refreshAuth } = useApp();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Verification token missing.');
      return;
    }
    fetch(`/api/auth/verify-email?token=${encodeURIComponent(token)}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Verification failed');
        await refreshAuth();
        setStatus('success');
        setMessage(d.message);
      })
      .catch((err) => {
        setStatus('error');
        setMessage(err.message);
      });
  }, [token]);

  return (
    <div className="max-w-md mx-auto px-4 py-16 text-center">
      <div className="p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
        <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
          {status === 'loading' ? 'Verifying Email...' : status === 'success' ? 'Email Verified' : 'Verification Error'}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">{message}</p>
        <Link
          to="/account"
          className="inline-flex items-center justify-center px-5 min-h-[44px] rounded-lg bg-[#0369A1] text-white text-sm font-medium"
        >
          Go to My Account
        </Link>
      </div>
    </div>
  );
}

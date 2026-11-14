import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MapPin, Phone, Mail, MessageCircle, CheckCircle2 } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { useApp } from '../context/AppContext';

export function ContactPage() {
  const [searchParams] = useSearchParams();
  const { notify } = useApp();

  const initialType = searchParams.get('type') === 'custom_plan' ? 'custom_plan' : 'contact';
  const [inquiryType, setInquiryType] = useState<'contact' | 'custom_plan'>(initialType);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [plotSize, setPlotSize] = useState('');
  const [city, setCity] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const resp = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          phone,
          inquiryType,
          plotSize: inquiryType === 'custom_plan' ? plotSize : '',
          city,
          message,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        notify.error(data.error || 'Could not submit inquiry.');
        return;
      }
      setSubmitted(true);
      notify.success('Inquiry sent to Sky Design Studio.');
    } catch {
      notify.error('Network error submitting form.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SeoHead
        title="Contact & Request Custom House Plan | Sky Design Studio"
        description="Get in touch with Sky Design Studio in Bengaluru for bespoke residential architecture, interior design, or custom plot floor plans."
        canonicalPath="/contact"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="max-w-2xl pb-10 border-b border-slate-200 dark:border-slate-800">
          <p className="text-xs font-medium uppercase tracking-wider text-sky-700 dark:text-sky-400">
            Studio Consultation
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold text-slate-900 dark:text-white">
            Start a conversation with our architects
          </h1>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
            Reach out for custom floor plans, structural packages, or full interior commissions anywhere in India.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Contact / Custom Plan Form */}
          <div className="lg:col-span-7">
            <div className="p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-800 mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setInquiryType('contact');
                    setSubmitted(false);
                  }}
                  className={`px-4 py-2 min-h-[40px] rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    inquiryType === 'contact'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  General Inquiry
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInquiryType('custom_plan');
                    setSubmitted(false);
                  }}
                  className={`px-4 py-2 min-h-[40px] rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    inquiryType === 'custom_plan'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Request Custom Plan
                </button>
              </div>

              {submitted ? (
                <div className="py-10 text-center space-y-3">
                  <CheckCircle2 className="w-10 h-10 text-sky-600 mx-auto" />
                  <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
                    Thank you, {name}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                    Your brief has been logged with our design desk. One of our principal architects will get back to you
                    within one business day.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setMessage('');
                    }}
                    className="mt-4 px-5 py-2.5 min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Karthik Rao"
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
                        placeholder="karthik@example.in"
                        className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Phone / WhatsApp
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98XXX XXXXX"
                        className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        City / Site Location
                      </label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="e.g. Bengaluru, Pune, Jaipur"
                        className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  {inquiryType === 'custom_plan' && (
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Plot Size &amp; Facing
                      </label>
                      <input
                        type="text"
                        value={plotSize}
                        onChange={(e) => setPlotSize(e.target.value)}
                        placeholder="e.g. 32×45 ft, North-East corner plot, G+2"
                        className="w-full min-h-[44px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Project Requirements *
                    </label>
                    <textarea
                      required
                      minLength={10}
                      rows={5}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Share your bedroom count, parking needs, Vastu preference, and target timeline..."
                      className="w-full p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto px-6 py-3 min-h-[44px] rounded-lg bg-[#0369A1] hover:bg-[#0EA5E9] disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
                  >
                    {submitting
                      ? 'Sending...'
                      : inquiryType === 'custom_plan'
                      ? 'Submit Custom Plan Request'
                      : 'Send Message'}
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Studio Address, Map Card & WhatsApp */}
          <div className="lg:col-span-5 space-y-6">
            <div className="p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
              <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
                Bengaluru Design Studio
              </h2>

              <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-sky-600 shrink-0 mt-1" />
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">Studio Address</p>
                    <p className="mt-0.5">402 Horizon Crest, Indiranagar 100 Feet Road, Bengaluru, Karnataka 560038</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-sky-600 shrink-0 mt-1" />
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">Telephone</p>
                    <a href="tel:+919820451120" className="font-mono-tabular hover:text-sky-600">
                      +91 98204 51120
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-sky-600 shrink-0 mt-1" />
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">Studio Email</p>
                    <a href="mailto:studio@skydesignstudio.in" className="hover:text-sky-600">
                      studio@skydesignstudio.in
                    </a>
                  </div>
                </div>
              </div>

              <a
                href="https://wa.me/919820451120?text=Hello%20Sky%20Design%20Studio%2C%20I%20would%20like%20to%20discuss%20a%20house%20plan."
                target="_blank"
                rel="noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Chat on WhatsApp
              </a>
            </div>

            {/* Clean Architectural Location Card */}
            <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/60">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Studio Coordinates</p>
                  <p className="mt-1 text-sm font-mono-tabular font-medium text-slate-900 dark:text-white">
                    12.9784° N, 77.6408° E
                  </p>
                </div>
                <a
                  href="https://maps.google.com/?q=Indiranagar+100+Feet+Road+Bengaluru"
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 min-h-[40px] rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-white hover:border-sky-500 inline-flex items-center"
                >
                  Open in Maps
                </a>
              </div>
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Studio Hours: Monday – Saturday, 10:00 AM to 6:30 PM IST (Online consultations nationwide).
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

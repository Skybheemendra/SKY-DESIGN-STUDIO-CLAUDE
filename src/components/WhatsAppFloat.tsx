import { MessageCircle } from 'lucide-react';

export function WhatsAppFloat() {
  const message = encodeURIComponent(
    'Hello Sky Design Studio, I would like to inquire about customizing a house plan.'
  );

  return (
    <a
      href={`https://wa.me/919820451120?text=${message}`}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat with Sky Design Studio on WhatsApp"
      className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 px-4 min-h-[44px] rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium shadow-lg transition-transform duration-150 hover:-translate-y-0.5"
    >
      <MessageCircle className="w-4 h-4 shrink-0" />
      <span className="hidden sm:inline whitespace-nowrap">WhatsApp Architect</span>
    </a>
  );
}

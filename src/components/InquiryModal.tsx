import { Clock, Mail, MessageCircle, Phone, Send, X } from 'lucide-react';
import type { InquirySettings } from '../types/academy';
import { getSeasonalSubscriptionInfo } from '../utils/academyLogic';

interface InquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: InquirySettings;
}

export function InquiryModal({ isOpen, onClose, settings }: InquiryModalProps) {
  if (!isOpen) return null;

  const seasonal = getSeasonalSubscriptionInfo();
  const cleanWhatsapp = (settings.whatsapp || '').replace(/[^\d]/g, '');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="inquiry-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xl space-y-5 relative max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق نافذة الاستفسار والاشتراك"
          className="absolute top-4 left-4 p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-2 pt-1">
          <h2 id="inquiry-modal-title" className="text-xl font-bold text-slate-900 dark:text-white">
            {settings.title}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {settings.description}
          </p>
        </div>

        {/* Seasonal Duration Highlight */}
        <div className="p-4 rounded-xl bg-blue-50 dark:bg-sky-950/50 border border-blue-200 dark:border-sky-900 space-y-1">
          <p className="text-xs font-semibold text-blue-800 dark:text-sky-300">
            مدة الاشتراك المعتمدة حالياً: {seasonal.label}
          </p>
          <p className="text-xs text-blue-700 dark:text-sky-200/90 leading-relaxed">
            {seasonal.periodDescription}
          </p>
        </div>

        {/* Payment & Subscription Steps */}
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            خطوات الاشتراك والدفع
          </h3>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
            {settings.paymentInstructions}
          </div>
        </div>

        {/* Contact Channels */}
        <div className="space-y-2.5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            قنوات التواصل المباشر
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {cleanWhatsapp && (
              <a
                href={`https://wa.me/${cleanWhatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 p-3 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-sm font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span dir="ltr" className="truncate">{settings.whatsapp}</span>
              </a>
            )}
            {settings.telegram && (
              <a
                href={`https://t.me/${settings.telegram.replace(/^@/, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 p-3 rounded-xl border border-sky-200 dark:border-sky-900 bg-sky-50/70 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300 text-sm font-semibold hover:bg-sky-100 dark:hover:bg-sky-900/50 transition-colors"
              >
                <Send className="w-4 h-4 shrink-0" />
                <span dir="ltr" className="truncate">{settings.telegram}</span>
              </a>
            )}
            {settings.phone && (
              <div className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 text-sm">
                <Phone className="w-4 h-4 shrink-0 text-slate-500" />
                <span dir="ltr" className="font-mono-tabular truncate">{settings.phone}</span>
              </div>
            )}
            {settings.email && (
              <div className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 text-sm">
                <Mail className="w-4 h-4 shrink-0 text-slate-500" />
                <span dir="ltr" className="truncate">{settings.email}</span>
              </div>
            )}
          </div>
          {settings.workingHours && (
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 pt-1">
              <Clock className="w-4 h-4 shrink-0" />
              <span>{settings.workingHours}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

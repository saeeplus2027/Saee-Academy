import React from 'react';
import { Clock, CreditCard, ExternalLink, MessageCircle, Phone, X } from 'lucide-react';
import type { InquirySettings } from '../types/academy';
import { sanitizeSafeUrl } from '../utils/subscriptionSeason';

interface InquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: InquirySettings | null;
}

export function InquiryModal({ isOpen, onClose, settings }: InquiryModalProps) {
  if (!isOpen) return null;

  const title = settings?.title || 'للاستفسار والاشتراك في المواد';
  const instructions =
    settings?.instructions ||
    'الاشتراك يتم عبر التواصل المباشر معنا وإتمام الدفع خارج الموقع، ثم يقوم المسؤول بتفعيل المادة لحسابك فوراً بعد إرسال طلب الاشتراك من صفحة المادة.';
  const whatsappNumber = settings?.whatsappNumber || '';
  const phoneNumber = settings?.phoneNumber || '';
  const paymentMethods =
    settings?.paymentMethods || 'التواصل مع الإدارة لتحديد وسيلة الدفع المناسبة (كليك / محافظ إلكترونية / تحويل بنكي).';
  const workingHours = settings?.workingHours || 'يومياً من الساعة 9:00 صباحاً حتى 10:00 مساءً';
  const safeContactLink = settings?.contactLink ? sanitizeSafeUrl(settings.contactLink) : null;

  const cleanWaDigits = whatsappNumber.replace(/[^\d]/g, '');
  const waHref = cleanWaDigits ? `https://wa.me/${cleanWaDigits}` : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inquiry-modal-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-xl relative max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="absolute top-5 left-5 p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 id="inquiry-modal-title" className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-2 pl-8">
          {title}
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-line mb-6">
          {instructions}
        </p>

        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
              <CreditCard className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <span>طرق الدفع المعتمدة</span>
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {paymentMethods}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {whatsappNumber && (
              <div className="p-4 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300 mb-1">
                  <MessageCircle className="w-4 h-4" />
                  <span>واتساب</span>
                </div>
                <p dir="ltr" className="text-sm font-mono-nums text-slate-900 dark:text-slate-100 text-right mb-2">
                  {whatsappNumber}
                </p>
                {waHref && (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                  >
                    <span>مراسلة مباشرة عبر واتساب</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            )}

            {phoneNumber && (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  <Phone className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                  <span>رقم الهاتف</span>
                </div>
                <p dir="ltr" className="text-sm font-mono-nums text-slate-900 dark:text-slate-100 text-right">
                  {phoneNumber}
                </p>
              </div>
            )}
          </div>

          {workingHours && (
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 pt-1">
              <Clock className="w-4 h-4 text-slate-400 shrink-0" />
              <span>ساعات الرد والتفعيل: {workingHours}</span>
            </div>
          )}

          {safeContactLink && (
            <a
              href={safeContactLink}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-700 dark:bg-blue-600 text-white text-sm font-medium hover:bg-blue-800 dark:hover:bg-blue-500 transition-colors"
            >
              <span>فتح رابط التواصل المباشر</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

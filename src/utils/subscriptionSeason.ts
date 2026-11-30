import type { DegreeType } from '../types/academy';

export interface SeasonalSubscriptionInfo {
  months: 2 | 4;
  days: number;
  label: string;
  detailNote: string;
  currentMonthNumber: number;
  currentMonthName: string;
}

const ARABIC_MONTHS = [
  'يناير (1)',
  'فبراير (2)',
  'مارس (3)',
  'أبريل (4)',
  'مايو (5)',
  'يونيو (6)',
  'يوليو (7)',
  'أغسطس (8)',
  'سبتمبر (9)',
  'أكتوبر (10)',
  'نوفمبر (11)',
  'ديسمبر (12)',
];

/**
 * Computes seasonal subscription duration based on the current calendar month:
 * - Months 10, 11, 12, 1, 2, 3, 4 -> 4 months (120 days)
 * - Months 5, 6, 7, 8 -> 2 months (60 days)
 * - Month 9 -> 4 months (120 days, start of academic semester)
 */
export function getSeasonalSubscriptionInfo(date: Date = new Date()): SeasonalSubscriptionInfo {
  const month = date.getMonth() + 1; // 1..12
  const currentMonthName = ARABIC_MONTHS[month - 1] || `شهر ${month}`;

  const isSummerPeriod = month >= 5 && month <= 8;

  if (isSummerPeriod) {
    return {
      months: 2,
      days: 60,
      label: 'شهرين',
      detailNote:
        'الاشتراك في الأشهر (5، 6، 7، 8) يكون لمدة شهرين، بينما يكون لمدة 4 أشهر في الأشهر (10 إلى 4).',
      currentMonthNumber: month,
      currentMonthName,
    };
  }

  return {
    months: 4,
    days: 120,
    label: '4 أشهر',
    detailNote:
      'الاشتراك في الأشهر (10، 11، 12، 1، 2، 3، 4) يكون لمدة 4 أشهر، بينما يكون لمدة شهرين في الأشهر (5، 6، 7، 8).',
    currentMonthNumber: month,
    currentMonthName,
  };
}

export function formatDegreeLabel(degreeType: DegreeType): string {
  return degreeType === 'diploma' ? 'دبلوم' : 'بكالوريوس';
}

/**
 * Strictly validates URLs to block XSS/unsafe schemes (javascript:, data:, vbscript:, file:).
 * Returns sanitized URL string or null if invalid.
 */
export function sanitizeSafeUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 1000) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Parses YouTube, Vimeo, or Google Drive links into safe embeddable URLs,
 * or returns direct video file URL if mp4/webm.
 */
export function resolveVideoEmbed(rawUrl: string): {
  type: 'iframe' | 'video' | 'external';
  src: string;
} {
  const safe = sanitizeSafeUrl(rawUrl);
  if (!safe) {
    return { type: 'external', src: '' };
  }

  try {
    const u = new URL(safe);
    const host = u.hostname.toLowerCase();

    // YouTube
    if (host.includes('youtube.com') || host === 'youtu.be') {
      let videoId = '';
      if (host === 'youtu.be') {
        videoId = u.pathname.replace('/', '').split('/')[0];
      } else if (u.pathname.startsWith('/embed/')) {
        videoId = u.pathname.split('/embed/')[1]?.split('/')[0] || '';
      } else {
        videoId = u.searchParams.get('v') || '';
      }
      if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
        return {
          type: 'iframe',
          src: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`,
        };
      }
    }

    // Vimeo
    if (host.includes('vimeo.com')) {
      const segments = u.pathname.split('/').filter(Boolean);
      const id = segments[segments.length - 1];
      if (id && /^\d+$/.test(id)) {
        return {
          type: 'iframe',
          src: `https://player.vimeo.com/video/${id}`,
        };
      }
    }

    // Google Drive preview
    if (host.includes('drive.google.com')) {
      const match = u.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      if (match?.[1]) {
        return {
          type: 'iframe',
          src: `https://drive.google.com/file/d/${match[1]}/preview`,
        };
      }
    }

    // Direct HTML5 Video
    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(u.pathname)) {
      return { type: 'video', src: safe };
    }

    return { type: 'external', src: safe };
  } catch {
    return { type: 'external', src: safe };
  }
}

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function makeSafeDocId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : Math.random().toString(36).slice(2, 12);
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20) || 'item';
  return `${cleanPrefix}_${Date.now().toString(36)}_${randomPart}`;
}

export function formatArabicDate(date: Date | null | undefined): string {
  if (!date) return '—';
  return new Intl.DateTimeFormat('ar-JO', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

const WEEKDAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const DAY_MS = 24 * 60 * 60 * 1000;

function startOfDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

function timeOf(d: Date): string {
  const hours = d.getHours();
  const mins = d.getMinutes().toString().padStart(2, '0');
  const period = hours >= 12 ? 'م' : 'ص';
  return `${(hours % 12 || 12).toString().padStart(2, '0')}:${mins} ${period}`;
}

/**
 * Human Arabic date for an order / event time:
 * `الآن` · `منذ 5 دقائق` · `اليوم، 02:30 م` · `أمس، 02:30 م` · `الإثنين، 02:30 م` (this week) · `2026/11/03، 02:30 م`.
 * Returns the raw value when it can't be parsed, and `fallback` when it's empty.
 */
export function formatRelativeDate(raw: string | null | undefined, fallback = 'الآن'): string {
  if (!raw) return fallback;
  const d = new Date(raw);
  if (isNaN(d.getTime())) return raw;

  const now = new Date();
  const diffMin = Math.floor((now.getTime() - d.getTime()) / 60000);
  if (diffMin >= 0 && diffMin < 1) return 'الآن';
  if (diffMin >= 1 && diffMin < 60) {
    if (diffMin === 1) return 'منذ دقيقة';
    if (diffMin === 2) return 'منذ دقيقتين';
    return diffMin <= 10 ? `منذ ${diffMin} دقائق` : `منذ ${diffMin} دقيقة`;
  }

  const days = Math.round((startOfDay(now) - startOfDay(d)) / DAY_MS);
  const time = timeOf(d);
  if (days === 0) return `اليوم، ${time}`;
  if (days === 1) return `أمس، ${time}`;
  if (days > 1 && days < 7) return `${WEEKDAYS[d.getDay()]}، ${time}`;

  const month = (d.getMonth() + 1).toString().padStart(2, '0');
  const day = d.getDate().toString().padStart(2, '0');
  return `${d.getFullYear()}/${month}/${day}، ${time}`;
}

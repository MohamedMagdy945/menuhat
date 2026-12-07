import { DeliveryDriverDocument } from './models/delivery-driver-document.model';

/** The six driver document photos, in display order. */
export const DRIVER_DOCUMENTS: readonly DeliveryDriverDocument[] = [
  { key: 'nationalIdURL', label: 'صورة البطاقة الشخصية', icon: 'badge' },
  { key: 'drivingLicenseURL', label: 'رخصة القيادة', icon: 'id_card' },
  { key: 'vehicleLicenseURL', label: 'رخصة المركبة', icon: 'two_wheeler' },
  { key: 'criminalRecordURL', label: 'الفيش الجنائي', icon: 'gavel' },
  { key: 'responsibilityFormURL', label: 'إقرار المسؤولية', icon: 'assignment' },
  { key: 'guaranteeFormURL', label: 'إيصال الأمانة / الضمان', icon: 'verified_user' },
];

const DATE = new Intl.DateTimeFormat('ar-EG', { dateStyle: 'medium' });

export function formatDriverDate(value: string | null | undefined): string {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : DATE.format(d);
}

/** Up to two initials for the avatar. */
export function driverInitials(name: string | null | undefined): string {
  return (name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

/** Backend error text, else the fallback. */
export function apiErrorMessage(err: unknown, fallback: string): string {
  const e = err as { error?: unknown } | null;
  const body = e?.error as { message?: string; errors?: Record<string, string[]> } | string | null;
  if (typeof body === 'string' && body.trim()) return body;
  if (body && typeof body === 'object') {
    if (body.message) return body.message;
    const first = body.errors && Object.values(body.errors)[0]?.[0];
    if (first) return first;
  }
  return fallback;
}

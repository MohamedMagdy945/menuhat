import { USER_TYPES } from '../../../core/constants/user-types.constants';

/** Arabic label per `userTypeId` (users list + user details). */
export const ADMIN_USER_TYPE_LABELS: Record<number, string> = {
  [USER_TYPES.owner]: 'صاحب مطعم',
  [USER_TYPES.admin]: 'مدير',
  [USER_TYPES.customer]: 'عميل',
};

/** Badge classes per `userTypeId`. */
export const ADMIN_USER_TYPE_CLASSES: Record<number, string> = {
  [USER_TYPES.owner]: 'bg-orange-50 text-orange-700 border-orange-100',
  [USER_TYPES.admin]: 'bg-violet-50 text-violet-700 border-violet-100',
  [USER_TYPES.customer]: 'bg-sky-50 text-sky-700 border-sky-100',
};

export const ADMIN_USER_TYPE_FALLBACK_CLASS = 'bg-slate-50 text-slate-600 border-slate-100';

/** The backend stores placeholder values such as "string" — only real paths are images. */
export function isAdminUserPhotoPath(path: string | null | undefined): boolean {
  const value = path?.trim();
  return !!value && value !== 'string' && (value.includes('/') || value.includes('.'));
}

export function toAdminUserInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

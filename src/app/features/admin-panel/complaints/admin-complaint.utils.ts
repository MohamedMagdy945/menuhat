import { AdminComplaint } from './models/admin-complaint.model';
import { AdminComplaintRow } from './models/admin-complaint-row.model';
import { AdminComplaintStatus } from './models/admin-complaint-status.model';

/** Pill / dot colors per complaint status id (1 استلام, 2 قيد المعالجة, 3 تم الحل, 4 إغلاق, 5 رفض). */
const STATUS_CLASSES: Record<number, { pill: string; dot: string }> = {
  1: { pill: 'bg-blue-50 text-blue-600 border-blue-200', dot: 'bg-blue-500' },
  2: { pill: 'bg-amber-50 text-amber-600 border-amber-200', dot: 'bg-amber-500' },
  3: { pill: 'bg-emerald-50 text-emerald-600 border-emerald-200', dot: 'bg-emerald-500' },
  4: { pill: 'bg-slate-100 text-slate-600 border-slate-200', dot: 'bg-slate-400' },
  5: { pill: 'bg-rose-50 text-rose-600 border-rose-200', dot: 'bg-rose-500' },
};
const STATUS_FALLBACK = {
  pill: 'bg-slate-100 text-slate-600 border-slate-200',
  dot: 'bg-slate-400',
};

/** Display-ready complaint (list table and complaint-details page). */
export function toAdminComplaintRow(
  c: AdminComplaint,
  statuses: AdminComplaintStatus[],
): AdminComplaintRow {
  const statusId = c.complaintStatusId ?? 0;
  const statusName =
    statuses.find((s) => s.id === statusId)?.name ?? c.complaintStatusName ?? 'غير محدد';
  const colors = STATUS_CLASSES[statusId] ?? STATUS_FALLBACK;
  const date = c.insertDate ? new Date(c.insertDate) : null;
  return {
    complaint: c,
    number: c.serial || `#${c.id}`,
    title: c.title?.trim() || 'بدون عنوان',
    description: c.discription?.trim() || '',
    sender: c.fullName?.trim() || c.clientName?.trim() || 'غير معروف',
    restaurant: c.clientName?.trim() || null,
    phone: c.phone?.trim() || null,
    email: c.email?.trim() || null,
    date: date && !isNaN(date.getTime()) ? date : null,
    statusLabel: statusName,
    statusClass: colors.pill,
    statusDot: colors.dot,
  };
}

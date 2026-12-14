import { ComplaintStatus } from './complaint-status.model';

/** One owner complaint from GET /SupportComplaints (normalized in SupportService). */
export interface ComplaintItem {
  id: number | string;
  /** Serial from the backend, else `#{id}`. */
  code: string;
  title: string;
  phone: string;
  /** Formatted for display (e.g. «14 ديسمبر 2026، 10:30 ص»); empty when unknown. */
  date: string;
  status: ComplaintStatus;
  /** 1 استلام, 2 قيد المعالجة, 3 تم الحل, 4 إغلاق, 5 رفض (FillComplaintStatusesDropdown). */
  statusId?: number | null;
  discription: string;
  email?: string;
  menuId?: number;
  base64Images?: string[];
  /** Resolved image URLs (details endpoint). */
  images?: string[];
  /** Formatted `lastModifiedDate`; empty when never modified. */
  lastModified?: string;
}

/** GET /CommonData/FillComplaintStatusesDropdown item (1 استلام, 2 قيد المعالجة, 3 تم الحل, 4 إغلاق, 5 رفض). */
export interface AdminComplaintStatus {
  id: number;
  name: string;
  description?: string | null;
}

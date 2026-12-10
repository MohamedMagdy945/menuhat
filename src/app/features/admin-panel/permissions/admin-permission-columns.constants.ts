import { AdminPermissionColumn } from './models/admin-permission-column.model';

/** Matrix columns, in backend order. */
export const ADMIN_PERMISSION_COLUMNS: AdminPermissionColumn[] = [
  { key: 'open', label: 'فتح' },
  { key: 'read', label: 'عرض' },
  { key: 'insert', label: 'إضافة' },
  { key: 'update', label: 'تعديل' },
  { key: 'delete', label: 'حذف' },
  { key: 'print', label: 'طباعة' },
];

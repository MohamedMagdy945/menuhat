import { StatusConfig } from '../models/status-config.model';

/**
 * Label + pill classes + icon per order status id. Orders (EMHome/GetMyOrders) use the menu
 * order statuses — CommonData/FillMenuOrderStatusDropdown: 1 pending, 2 preparing,
 * 3 out for delivery, 4 completed, 5 rejected, 6 cancelled.
 */
export function getOrderStatusConfig(statusId: number | null | undefined): StatusConfig {
  switch (statusId) {
    case 1:
      return { label: 'في انتظار القبول', classes: 'bg-amber-50 text-amber-600', icon: 'schedule' };
    case 2:
      return { label: 'جاري التجهيز', classes: 'bg-orange-50 text-orange-600', icon: 'skillet' };
    case 3:
      return { label: 'جاري التوصيل', classes: 'bg-sky-50 text-sky-600', icon: 'local_shipping' };
    case 4:
      return { label: 'مكتمل', classes: 'bg-emerald-50 text-emerald-600', icon: 'check_circle' };
    case 5:
      return { label: 'مرفوض', classes: 'bg-rose-50 text-rose-500', icon: 'cancel' };
    case 6:
      return { label: 'ملغي', classes: 'bg-slate-100 text-slate-500', icon: 'block' };
    default:
      return {
        label: 'قيد المتابعة',
        classes: 'bg-slate-100 text-slate-600',
        icon: 'hourglass_top',
      };
  }
}

/** Only orders still waiting for the restaurant (status 1) can be cancelled. */
export function canCancelOrder(statusId: number | null | undefined): boolean {
  return statusId === 1;
}

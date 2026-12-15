import { FormBuilder, Validators } from '@angular/forms';
import { DropdownItem } from '../../../core/models/dropdown-item.model';
import { FormSelectOption } from '../../../shared/models/form-select-option.model';
import { RestaurantFormGroup } from './models/restaurant-form-group.model';
import { RestaurantMediaKind } from './models/restaurant-media-kind.model';

/** Shared by the add (restaurant-create) and edit (restaurant-edit) restaurant pages. */

export const RESTAURANT_MAX_FILE_SIZE = 5 * 1024 * 1024;

/** `withOwner`: the add page also asks for the owner (userId) and visibility. */
export function createRestaurantForm(fb: FormBuilder, withOwner: boolean): RestaurantFormGroup {
  return fb.nonNullable.group({
    userId: ['', withOwner ? [Validators.required, Validators.pattern(/^[1-9]\d*$/)] : []],
    clientName: ['', [Validators.required, Validators.minLength(2)]],
    clientName_En: [''],
    governmentId: [null as number | null, Validators.required],
    cityId: [null as number | null, Validators.required],
    address: [''],
    address_En: [''],
    latitude: ['', Validators.pattern(/^-?\d+(\.\d+)?$/)],
    longitude: ['', Validators.pattern(/^-?\d+(\.\d+)?$/)],
    fieldId: [null as number | null, Validators.required],
    orderConditionId: [null as number | null, Validators.required],
    fromTime: ['10:00', Validators.required],
    toTime: ['22:00', Validators.required],
    notes: [''],
    isVisable: [true],
  });
}

/** Common body fields of PostMenu / PutMenu. Times are "HH:mm:ss". */
export function restaurantRequestBody(form: RestaurantFormGroup) {
  const v = form.getRawValue();
  return {
    clientName: v.clientName.trim(),
    clientName_En: v.clientName_En.trim() || null,
    governmentId: Number(v.governmentId),
    cityId: Number(v.cityId),
    address: v.address.trim() || null,
    address_En: v.address_En.trim() || null,
    fieldId: Number(v.fieldId),
    orderConditionId: Number(v.orderConditionId),
    latitude: v.latitude.trim() ? Number(v.latitude) : null,
    longitude: v.longitude.trim() ? Number(v.longitude) : null,
    fromTime: toTimeSpan(v.fromTime),
    toTime: toTimeSpan(v.toTime),
    // The backend rejects `notes: null` with a 400; "" is accepted.
    notes: v.notes.trim(),
  };
}

/** Warning to show for a file that can't be used, or null when it is fine. */
export function restaurantFileProblem(kind: RestaurantMediaKind, file: File): string | null {
  const allowed = kind === 'pdf' ? /^(image\/|application\/pdf$)/ : /^image\//;
  if (!allowed.test(file.type)) {
    return kind === 'pdf'
      ? 'اختر ملف PDF أو صورة'
      : kind === 'logo'
        ? 'اختر صورة للشعار'
        : 'اختر صورة للغلاف';
  }
  if (file.size > RESTAURANT_MAX_FILE_SIZE) return 'حجم الملف يجب ألا يزيد عن 5 ميجابايت';
  return null;
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/** Backend errors come as `{ message: string }` or `{ message: { value } }`. */
export function apiErrorMessage(err: unknown, fallback: string): string {
  const message = (err as { error?: { message?: unknown } })?.error?.message;
  if (typeof message === 'string' && message) return message;
  const value = (message as { value?: unknown } | undefined)?.value;
  return typeof value === 'string' && value ? value : fallback;
}

export function toSelectOptions(list: DropdownItem[] | null): FormSelectOption[] {
  return (list ?? []).map((item) => ({ value: item.id, label: item.name }));
}

/** "10:00" → "10:00:00" (TimeSpan). */
function toTimeSpan(value: string): string {
  return value.length === 5 ? `${value}:00` : value;
}

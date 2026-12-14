import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  output,
  signal,
} from '@angular/core';
import { MenusService } from '../../menus.service';
import { ToastService } from '../../../../../core/services/toast.service';

const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

/**
 * Inline «إضافة قسم رئيسي» form shown in the categories list section —
 * POST /MenuMainCategories/{restaurantSerial} via MenusService.createMainCategory (which reloads the list).
 */
@Component({
  selector: 'app-add-menu-category',
  templateUrl: './add-menu-category.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddMenuCategoryComponent {
  private readonly _menus = inject(MenusService);
  private readonly _toast = inject(ToastService);

  readonly name = signal('');
  readonly nameEn = signal('');
  readonly description = signal('');
  readonly descriptionEn = signal('');
  /** Optional photo (data URL, sent as `photo.base64String`). */
  readonly photo = signal<string | null>(null);
  readonly photoName = signal('');
  readonly isSaving = this._menus.isSaving;
  readonly canSave = computed(() => !!this.name().trim() && !this.isSaving());

  /** A category was added (the list is reloaded by the service). */
  readonly saved = output<void>();
  readonly cancelled = output<void>();

  cancel(): void {
    this.cancelled.emit();
  }

  save(): void {
    if (!this.canSave()) return;
    this._menus
      .createMainCategory({
        name: this.name().trim(),
        name_En: this.nameEn().trim() || undefined,
        description: this.description(),
        description_En: this.descriptionEn(),
        photoDataUrl: this.photo(),
      })
      .subscribe({
        next: () => {
          this._toast.success('تم إضافة القسم الرئيسي');
          this.name.set('');
          this.nameEn.set('');
          this.description.set('');
          this.descriptionEn.set('');
          this.clearPhoto();
          this.saved.emit();
        },
        error: (err) => this._toast.error(errorText(err, 'تعذر إضافة القسم، حاول مرة أخرى')),
      });
  }

  onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      this._toast.error('اختر ملف صورة');
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      this._toast.error('حجم الصورة يجب ألا يزيد عن 3 ميجابايت');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      this.photo.set(String(reader.result ?? '') || null);
      this.photoName.set(file.name);
    };
    reader.onerror = () => this._toast.error('تعذر قراءة الصورة');
    reader.readAsDataURL(file);
  }

  clearPhoto(): void {
    this.photo.set(null);
    this.photoName.set('');
  }
}

/** Backend errors come as `{ message: string }`, `{ message: { value } }` or a plain string. */
function errorText(err: unknown, fallback: string): string {
  const body = (err as { error?: unknown })?.error;
  if (typeof body === 'string' && body.trim()) return body;
  const message = (body as { message?: unknown } | null)?.message;
  if (typeof message === 'string' && message) return message;
  const value = (message as { value?: unknown } | undefined)?.value;
  return typeof value === 'string' && value ? value : fallback;
}

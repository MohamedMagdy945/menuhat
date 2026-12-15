import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { MenuMainCategory } from '../../models/menu-main-category.model';
import { MenusService } from '../../menus.service';
import { ToastService } from '../../../../../core/services/toast.service';

const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

/**
 * Inline «إضافة / تعديل قسم رئيسي» form shown in the categories list section —
 * add: POST /MenuMainCategories/{restaurantSerial} (MenusService.createMainCategory);
 * edit (`category` set): PUT /MenuMainCategories/{id} (MenusService.updateMainCategory).
 * Both reload the list.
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
  /** Category to edit; null = add a new one. */
  readonly category = input<MenuMainCategory | null>(null);
  readonly isEdit = computed(() => !!this.category());
  readonly catOrder = signal(0);
  /** Current server photo (edit mode), shown until a new one is picked or it is removed. */
  readonly currentPhoto = signal('');
  /** Edit mode: the user removed the current photo without picking a new one. */
  readonly photoRemoved = signal(false);
  readonly isSaving = this._menus.isSaving;
  readonly canSave = computed(() => !!this.name().trim() && !this.isSaving());

  /** A category was added (the list is reloaded by the service). */
  readonly saved = output<void>();
  readonly cancelled = output<void>();

  constructor() {
    // Edit mode: fill the form from the category.
    effect(() => {
      const cat = this.category();
      if (!cat) return;
      untracked(() => {
        this.name.set(cat.menuMainCategoryName || cat.name || '');
        this.nameEn.set(cat.menuMainCategoryName_En || cat.name_En || '');
        this.description.set(cat.description || '');
        this.descriptionEn.set(cat.description_En || '');
        this.catOrder.set(cat.catOrder ?? 0);
        this.clearPhoto();
        this.photoRemoved.set(false);
        this.currentPhoto.set(cat.photoURL ? this._menus.resolveImageUrl(cat.photoURL) : '');
      });
    });
  }

  cancel(): void {
    this.cancelled.emit();
  }

  save(): void {
    if (!this.canSave()) return;
    const editing = this.category();
    if (editing) {
      this._menus
        .updateMainCategory(editing.id, {
          name: this.name().trim(),
          name_En: this.nameEn().trim() || undefined,
          description: this.description(),
          description_En: this.descriptionEn(),
          catOrder: this.catOrder(),
          // Omitted = keep the current photo (null would clear it on the backend).
          photo: this.photo() ?? (this.photoRemoved() ? null : undefined),
        })
        .subscribe({
          next: () => {
            this._toast.success('تم تعديل القسم الرئيسي');
            this.saved.emit();
          },
          error: (err) => this._toast.error(errorText(err, 'تعذر تعديل القسم، حاول مرة أخرى')),
        });
      return;
    }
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

  removeCurrentPhoto(): void {
    this.currentPhoto.set('');
    this.photoRemoved.set(true);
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

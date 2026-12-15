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
import { MenuSubCategoriesService } from '../menu-sub-categories-page/menu-sub-categories.service';
import { MenuMainCategory } from '../../models/menu-main-category.model';
import { MenuSubCategory } from '../../models/menu-sub-category.model';
import { ToastService } from '../../../../../core/services/toast.service';

const MAX_PHOTO_BYTES = 3 * 1024 * 1024;

/**
 * Inline «إضافة / تعديل قسم فرعي» form shown in the sub-categories section — same style as the
 * main-category form. Add: POST /MenuSubCategories/{restaurantSerial}; edit (`subCategory` set):
 * PUT /MenuSubCategories/{id}?serial= via MenuSubCategoriesService.
 */
@Component({
  selector: 'app-add-menu-sub-category',
  templateUrl: './add-menu-sub-category.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddMenuSubCategoryComponent {
  private readonly _subCategories = inject(MenuSubCategoriesService);
  private readonly _toast = inject(ToastService);

  readonly mainCategories = input.required<MenuMainCategory[]>();
  /** Preselected main category (the active filter, else the first one). */
  readonly defaultCategoryId = input<number | null>(null);
  /** Sub-category to edit; null = add a new one. */
  readonly subCategory = input<MenuSubCategory | null>(null);
  readonly isEdit = computed(() => !!this.subCategory());

  readonly saved = output<void>();
  readonly cancelled = output<void>();

  readonly menuCategoryId = signal(0);
  readonly name = signal('');
  readonly nameEn = signal('');
  readonly description = signal('');
  readonly descriptionEn = signal('');
  readonly catOrder = signal(0);
  /** Optional photo (data URL, sent as `photoURL.base64String`). */
  readonly photo = signal<string | null>(null);
  readonly photoName = signal('');
  /** Current server photo (edit mode), shown until a new one is picked or it is cleared. */
  readonly currentPhoto = signal('');
  /** Edit mode: the user removed the current photo without picking a new one. */
  readonly photoRemoved = signal(false);
  readonly isSaving = this._subCategories.isSaving;
  readonly canSave = computed(
    () => !!this.name().trim() && this.menuCategoryId() > 0 && !this.isSaving(),
  );

  constructor() {
    // Edit mode: fill the form from the sub-category.
    effect(() => {
      const sub = this.subCategory();
      if (!sub) return;
      untracked(() => {
        this.menuCategoryId.set(sub.menuCategoryId || sub.menuMainCategoryId || 0);
        this.name.set(sub.menuSubCategoryName || sub.name || '');
        this.nameEn.set(sub.menuSubCategoryName_En || sub.name_En || '');
        this.description.set(sub.description || '');
        this.descriptionEn.set(sub.description_En || '');
        this.catOrder.set(sub.catOrder ?? 0);
        this.clearPhoto();
        this.photoRemoved.set(false);
        this.currentPhoto.set(
          sub.photoURL ? this._subCategories.resolveImageUrl(sub.photoURL) : '',
        );
      });
    });
    // Preselect once the main categories are known; never override the user's own choice.
    effect(() => {
      const cats = this.mainCategories();
      const preferred = this.defaultCategoryId();
      if (untracked(this.menuCategoryId) > 0 || cats.length === 0) return;
      const id = preferred && cats.some((c) => c.id === preferred) ? preferred : cats[0].id;
      this.menuCategoryId.set(id);
    });
  }

  cancel(): void {
    this.cancelled.emit();
  }

  save(): void {
    if (!this.canSave()) return;
    const editing = this.subCategory();
    if (editing) {
      this._subCategories
        .updateSubCategory(editing.id, {
          name: this.name().trim(),
          name_En: this.nameEn().trim() || undefined,
          menuCategoryId: this.menuCategoryId(),
          description: this.description(),
          description_En: this.descriptionEn(),
          catOrder: this.catOrder(),
          // Omitted = keep the current photo; null = remove it.
          photoBase64: this.photo() ?? (this.photoRemoved() ? null : undefined),
        })
        .subscribe({
          next: () => {
            this._toast.success('تم تعديل القسم الفرعي');
            this.saved.emit();
          },
          error: (err) =>
            this._toast.error(errorText(err, 'تعذر تعديل القسم الفرعي، حاول مرة أخرى')),
        });
      return;
    }
    this._subCategories
      .createSubCategory({
        name: this.name().trim(),
        name_En: this.nameEn().trim() || undefined,
        menuCategoryId: this.menuCategoryId(),
        description: this.description(),
        description_En: this.descriptionEn(),
        catOrder: this.catOrder(),
        photoBase64: this.photo(),
      })
      .subscribe({
        next: () => {
          this._toast.success('تم إضافة القسم الفرعي');
          this.name.set('');
          this.nameEn.set('');
          this.description.set('');
          this.descriptionEn.set('');
          this.catOrder.set(0);
          this.clearPhoto();
          this.saved.emit();
        },
        error: (err) => this._toast.error(errorText(err, 'تعذر إضافة القسم الفرعي، حاول مرة أخرى')),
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

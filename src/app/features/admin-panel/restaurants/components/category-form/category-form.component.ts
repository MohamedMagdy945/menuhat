import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ToastService } from '../../../../../core/services/toast.service';
import { FormInputComponent } from '../../../../../shared/components/form-input/form-input.component';
import { LoadingButtonComponent } from '../../../../../shared/components/loading-button/loading-button.component';
import { resolveAdminFileUrl } from '../../../utils/admin-file-url';
import { AdminRestaurantMediaFieldComponent } from '../restaurant-media-field/restaurant-media-field.component';
import { ConfirmModalComponent } from '../../../../../shared/components/confirm-modal/confirm-modal.component';
import { AdminCategoriesService } from '../../admin-categories.service';
import { AdminCategory } from '../../models/admin-category.model';
import { RestaurantPageStore } from '../../restaurant-page.store';

const MAX_FILE_SIZE = 5 * 1024 * 1024;

/**
 * Add / edit main category, inside the restaurant page (RestaurantPageStore gives the restaurant).
 * - `…/edit/categories/new`: PreparedForInsertMainCategory + PostMainCategory/{serial}.
 * - `…/edit/categories/:id/edit`: GetMainCategory/{id} → PutMainCategory/{id}; the photo is
 *   uploaded / deleted immediately (UpdatePhotoMainCategory / DeletePhotoMainCategory).
 */
@Component({
  selector: 'app-admin-category-form',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    FormInputComponent,
    LoadingButtonComponent,
    AdminRestaurantMediaFieldComponent,
    ConfirmModalComponent,
  ],
  templateUrl: './category-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminCategoryFormComponent implements OnInit {
  private readonly _categoriesService = inject(AdminCategoriesService);
  readonly store = inject(RestaurantPageStore);
  private readonly _toast = inject(ToastService);
  private readonly _router = inject(Router);
  private readonly _fb = inject(FormBuilder);

  private readonly _snapshot = inject(ActivatedRoute).snapshot;
  private readonly _id = Number(this._snapshot.paramMap.get('id')) || 0;
  readonly isEdit = !!this._id;
  /** Back to the restaurant's categories tab. */
  readonly backLink = this.store.link('categories');

  readonly isLoading = signal(this.isEdit);
  readonly notFound = signal(false);
  readonly isSaving = signal(false);

  /** Edit: the loaded category (restaurant name, number…). */
  readonly category = signal<AdminCategory | null>(null);
  /** Create: next number from PreparedForInsertMainCategory. */
  readonly nextNumber = signal<number | null>(null);

  /** Edit: resolved server URL. Create: picked image as a data URL. */
  readonly photo = signal('');
  readonly photoBusy = signal(false);
  readonly confirmPhotoDelete = signal(false);

  readonly form = this._fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    name_En: [''],
    description: [''],
    description_En: [''],
    catOrder: ['', Validators.pattern(/^\d+$/)],
  });

  readonly catOrderErrors = { pattern: 'أدخل رقمًا صحيحًا' };

  ngOnInit(): void {
    if (this.isEdit) {
      this.loadCategory();
    } else {
      this._categoriesService.getPreparedInsert().subscribe({
        next: (res) => this.nextNumber.set(res?.rank ?? null),
        error: (err) => console.error('Failed to prepare category insert:', err),
      });
    }
  }

  private loadCategory(): void {
    this._categoriesService.getCategory(this._id).subscribe({
      next: (category) => {
        this.category.set(category);
        this.photo.set(resolveAdminFileUrl(category.photoURL));
        this.form.patchValue({
          name: category.menuMainCategoryName ?? '',
          name_En: category.menuMainCategoryName_En ?? '',
          description: category.description ?? '',
          description_En: category.description_En ?? '',
          catOrder: category.catOrder != null ? String(category.catOrder) : '',
        });
        this.isLoading.set(false);
      },
      error: (err) => {
        if (err?.status !== 404) console.error('Failed to load category:', err);
        this.isLoading.set(false);
        this.notFound.set(true);
      },
    });
  }

  // ---------- Save ----------
  save(): void {
    if (this.isSaving() || this.isLoading()) return;
    const serial = this.store.serial();
    if (!this.isEdit && !serial) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this._toast.warning('يرجى ملء الحقول المطلوبة بشكل صحيح');
      return;
    }

    const v = this.form.getRawValue();
    const common = {
      name: v.name.trim(),
      name_En: v.name_En.trim() || null,
      description: v.description.trim() || null,
      description_En: v.description_En.trim() || null,
    };

    const request$ = this.isEdit
      ? this._categoriesService.updateCategory({
          ...common,
          id: this._id,
          catOrder: v.catOrder.trim() ? Number(v.catOrder) : null,
        })
      : this._categoriesService.createCategory(serial, {
          ...common,
          id: 0,
          photoURL: this.photo() ? { base64String: this.photo() } : null,
        });

    this.isSaving.set(true);
    request$.subscribe({
      next: () => {
        this.isSaving.set(false);
        this._toast.success(this.isEdit ? 'تم تحديث القسم' : 'تم إضافة القسم بنجاح');
        this._router.navigate(this.backLink);
      },
      error: (err) => {
        console.error('Failed to save category:', err);
        this.isSaving.set(false);
        this._toast.error(
          this.errorMessage(err, this.isEdit ? 'تعذر تحديث القسم' : 'تعذر إضافة القسم'),
        );
      },
    });
  }

  // ---------- Photo ----------
  async onPhotoSelected(file: File): Promise<void> {
    if (!file.type.startsWith('image/')) {
      this._toast.warning('اختر صورة');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      this._toast.warning('حجم الصورة يجب ألا يزيد عن 5 ميجابايت');
      return;
    }

    let dataUrl: string;
    try {
      dataUrl = await this.readAsDataUrl(file);
    } catch {
      this._toast.error('تعذر قراءة الصورة');
      return;
    }

    if (!this.isEdit) {
      this.photo.set(dataUrl);
      return;
    }

    this.photoBusy.set(true);
    this._categoriesService.updatePhoto(this._id, dataUrl).subscribe({
      next: (record) => {
        this.photoBusy.set(false);
        if (!record?.photoURL) {
          this._toast.error('لم يتم حفظ الصورة، حاول مرة أخرى');
          return;
        }
        this.photo.set(resolveAdminFileUrl(record.photoURL));
        this._toast.success('تم تحديث صورة القسم');
      },
      error: (err) => {
        console.error('Failed to upload category photo:', err);
        this.photoBusy.set(false);
        this._toast.error(this.errorMessage(err, 'تعذر رفع الصورة'));
      },
    });
  }

  onPhotoRemove(): void {
    if (!this.isEdit) {
      this.photo.set('');
      return;
    }
    this.confirmPhotoDelete.set(true);
  }

  deletePhoto(): void {
    if (this.photoBusy()) return;
    this.photoBusy.set(true);
    this._categoriesService.deletePhoto(this._id).subscribe({
      next: () => {
        this.photoBusy.set(false);
        this.confirmPhotoDelete.set(false);
        this.photo.set('');
        this._toast.success('تم حذف صورة القسم');
      },
      error: (err) => {
        console.error('Failed to delete category photo:', err);
        this.photoBusy.set(false);
        this.confirmPhotoDelete.set(false);
        this._toast.error(this.errorMessage(err, 'تعذر حذف الصورة'));
      },
    });
  }

  // ---------- Helpers ----------
  /** Backend errors come as `{ message: string }` or `{ message: { value } }`. */
  private errorMessage(err: unknown, fallback: string): string {
    const message = (err as { error?: { message?: unknown } })?.error?.message;
    if (typeof message === 'string' && message) return message;
    const value = (message as { value?: unknown } | undefined)?.value;
    return typeof value === 'string' && value ? value : fallback;
  }

  private readAsDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  }
}

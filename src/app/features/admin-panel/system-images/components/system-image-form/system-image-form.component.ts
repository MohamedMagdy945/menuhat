import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ToastService } from '../../../../../core/services/toast.service';
import { FormInputComponent } from '../../../../../shared/components/form-input/form-input.component';
import { LoadingButtonComponent } from '../../../../../shared/components/loading-button/loading-button.component';
import { AdminRestaurantMediaFieldComponent } from '../../../restaurants/components/restaurant-media-field/restaurant-media-field.component';
import { apiErrorMessage, readFileAsDataUrl } from '../../../restaurants/restaurant-form.utils';
import { AdminSystemImagesService } from '../../admin-system-images.service';

const MAX_IMAGE_MB = 5;

/**
 * Add system image page — `/admin/system-images/new`.
 * POST /Admin/AddCategoriesKeywords (SystemImageDTO; photo sent as a full data URL).
 */
@Component({
  selector: 'app-admin-system-image-form',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    FormInputComponent,
    LoadingButtonComponent,
    AdminRestaurantMediaFieldComponent,
  ],
  templateUrl: './system-image-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminSystemImageFormComponent {
  private readonly _service = inject(AdminSystemImagesService);
  private readonly _toast = inject(ToastService);
  private readonly _router = inject(Router);

  readonly form = inject(FormBuilder).nonNullable.group({
    itemName_ar: ['', [Validators.required, Validators.maxLength(200)]],
    itemName_en: ['', Validators.maxLength(200)],
    itemCategory_ar: ['', Validators.maxLength(200)],
    itemCategory_en: ['', Validators.maxLength(200)],
    keywords_ar: [''],
    keyWords_en: [''],
  });

  /** Selected image as a data URL ('' = none). */
  readonly photo = signal('');
  readonly photoMissing = signal(false);
  readonly saving = signal(false);

  async onPhotoSelected(file: File): Promise<void> {
    if (!file.type.startsWith('image/')) {
      this._toast.warning('اختر ملف صورة');
      return;
    }
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      this._toast.warning(`حجم الصورة يجب ألا يزيد عن ${MAX_IMAGE_MB} ميجابايت`);
      return;
    }
    try {
      this.photo.set(await readFileAsDataUrl(file));
      this.photoMissing.set(false);
    } catch {
      this._toast.error('تعذر قراءة الصورة');
    }
  }

  save(): void {
    if (this.saving()) return;
    const photo = this.photo();
    this.photoMissing.set(!photo);
    if (this.form.invalid || !photo) {
      this.form.markAllAsTouched();
      this._toast.warning('يرجى ملء الحقول المطلوبة واختيار صورة');
      return;
    }

    const v = this.form.getRawValue();
    const clean = (s: string) => s.trim() || null;
    this.saving.set(true);
    this._service
      .add({
        itemName_ar: clean(v.itemName_ar),
        itemName_en: clean(v.itemName_en),
        itemCategory_ar: clean(v.itemCategory_ar),
        itemCategory_en: clean(v.itemCategory_en),
        keywords_ar: clean(v.keywords_ar),
        keyWords_en: clean(v.keyWords_en),
        photoURL: { base64String: photo },
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this._toast.success('تمت إضافة الصورة إلى النظام');
          this._router.navigate(['/admin/system-images']);
        },
        error: (err) => {
          console.error('Failed to add system image:', err);
          this.saving.set(false);
          this._toast.error(apiErrorMessage(err, 'تعذر إضافة الصورة'));
        },
      });
  }
}

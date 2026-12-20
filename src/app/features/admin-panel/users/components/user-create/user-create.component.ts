import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonDateService } from '../../../../../core/common-data/common-date';
import { USER_TYPES } from '../../../../../core/constants/user-types.constants';
import { ToastService } from '../../../../../core/services/toast.service';
import { FormInputComponent } from '../../../../../shared/components/form-input/form-input.component';
import { FormSelectComponent } from '../../../../../shared/components/form-select/form-select.component';
import { LoadingButtonComponent } from '../../../../../shared/components/loading-button/loading-button.component';
import { FormSelectOption } from '../../../../../shared/models/form-select-option.model';
import { AdminRestaurantMediaFieldComponent } from '../../../restaurants/components/restaurant-media-field/restaurant-media-field.component';
import {
  apiErrorMessage,
  readFileAsDataUrl,
  toSelectOptions,
} from '../../../restaurants/restaurant-form.utils';
import { ADMIN_USER_TYPE_LABELS } from '../../admin-user-type.constants';
import { AdminUsersService } from '../../admin-users.service';
import { AdminAddUserRequest } from '../../models/admin-add-user-request.model';

const MAX_PHOTO_MB = 5;

/**
 * Add user page — `/admin/users/new`.
 * POST /Admin/AddUser (photo sent as a full data URL with optional title/description).
 */
@Component({
  selector: 'app-admin-user-create',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    FormInputComponent,
    FormSelectComponent,
    LoadingButtonComponent,
    AdminRestaurantMediaFieldComponent,
  ],
  templateUrl: './user-create.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminUserCreateComponent {
  private readonly _usersService = inject(AdminUsersService);
  private readonly _commonData = inject(CommonDateService);
  private readonly _toast = inject(ToastService);
  private readonly _router = inject(Router);

  readonly userTypeOptions: FormSelectOption[] = [
    { value: USER_TYPES.owner, label: ADMIN_USER_TYPE_LABELS[USER_TYPES.owner] },
    { value: USER_TYPES.customer, label: ADMIN_USER_TYPE_LABELS[USER_TYPES.customer] },
    { value: USER_TYPES.admin, label: ADMIN_USER_TYPE_LABELS[USER_TYPES.admin] },
  ];

  readonly langOptions: FormSelectOption[] = [
    { value: 'ar', label: 'العربية' },
    { value: 'en', label: 'English' },
  ];

  readonly governmentOptions = signal<FormSelectOption[]>([]);
  readonly cityOptions = signal<FormSelectOption[]>([]);
  readonly loadingGovernments = signal(false);
  readonly loadingCities = signal(false);

  /** Selected profile photo as a full data URL ('' = none). */
  readonly photo = signal('');
  readonly saving = signal(false);

  readonly customErrors = {
    mobile: {
      pattern: 'أدخل رقم هاتف صحيح',
    },
    password: {
      minlength: 'يجب ألا تقل كلمة المرور عن 8 أحرف',
    },
  };

  readonly form = inject(FormBuilder).nonNullable.group({
    userTypeId: [USER_TYPES.customer as number | null, Validators.required],
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    mobile: ['', [Validators.required, Validators.pattern(/^\+?[0-9\s-]{8,20}$/)]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    defaultLang: ['ar', Validators.required],
    isInTop: [false],
    governmentId: [null as number | null, Validators.required],
    cityId: [{ value: null as number | null, disabled: true }, Validators.required],
    address: [''],
    photoTitle: [''],
    photoDiscription: [''],
  });

  constructor() {
    this.loadGovernments();

    this.form.controls.governmentId.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((govId) => this.onGovernmentChange(govId));
  }

  private loadGovernments(): void {
    this.loadingGovernments.set(true);
    this._commonData.getGovernments().subscribe({
      next: (list) => {
        this.governmentOptions.set(toSelectOptions(list));
        this.loadingGovernments.set(false);
      },
      error: (err) => {
        console.error('Failed to load governments:', err);
        this.loadingGovernments.set(false);
        this._toast.error('تعذر تحميل المحافظات');
      },
    });
  }

  private onGovernmentChange(govId: number | string | null): void {
    const cityControl = this.form.controls.cityId;
    cityControl.setValue(null, { emitEvent: false });
    this.cityOptions.set([]);

    const numericId = Number(govId);
    if (!numericId) {
      cityControl.disable({ emitEvent: false });
      return;
    }

    cityControl.disable({ emitEvent: false });
    this.loadingCities.set(true);
    this._commonData.getCitiesByGovernmentId(numericId).subscribe({
      next: (list) => {
        this.cityOptions.set(toSelectOptions(list));
        this.loadingCities.set(false);
        cityControl.enable({ emitEvent: false });
      },
      error: (err) => {
        console.error('Failed to load cities:', err);
        this.loadingCities.set(false);
        this._toast.error('تعذر تحميل المدن');
      },
    });
  }

  async onPhotoSelected(file: File): Promise<void> {
    if (!file.type.startsWith('image/')) {
      this._toast.warning('اختر ملف صورة');
      return;
    }
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
      this._toast.warning(`حجم الصورة يجب ألا يزيد عن ${MAX_PHOTO_MB} ميجابايت`);
      return;
    }
    try {
      this.photo.set(await readFileAsDataUrl(file));
    } catch {
      this._toast.error('تعذر قراءة الصورة');
    }
  }

  removePhoto(): void {
    this.photo.set('');
    this.form.controls.photoTitle.setValue('');
    this.form.controls.photoDiscription.setValue('');
  }

  save(): void {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this._toast.warning('يرجى إكمال الحقول المطلوبة بشكل صحيح');
      return;
    }

    const v = this.form.getRawValue();
    const photoUrl = this.photo();
    const payload: AdminAddUserRequest = {
      id: 0,
      userTypeId: Number(v.userTypeId),
      fullName: v.fullName.trim(),
      email: v.email.trim(),
      mobile: v.mobile.trim(),
      password: v.password,
      defaultLang: v.defaultLang || 'ar',
      isInTop: !!v.isInTop,
      photo: photoUrl
        ? {
            base64String: photoUrl,
            photoTitle: v.photoTitle.trim(),
            photoDiscription: v.photoDiscription.trim(),
          }
        : null,
      governmentId: Number(v.governmentId),
      cityId: Number(v.cityId),
      address: v.address.trim(),
    };

    this.saving.set(true);
    this._usersService.addUser(payload).subscribe({
      next: () => {
        this.saving.set(false);
        this._toast.success('تمت إضافة المستخدم بنجاح');
        this._router.navigate(['/admin/users']);
      },
      error: (err) => {
        console.error('Failed to add user:', err);
        this.saving.set(false);
        this._toast.error(apiErrorMessage(err, 'تعذر إضافة المستخدم'));
      },
    });
  }
}

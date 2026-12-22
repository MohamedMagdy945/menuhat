import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonDateService } from '../../../../../core/common-data/common-date';
import { USER_TYPES } from '../../../../../core/constants/user-types.constants';
import { ToastService } from '../../../../../core/services/toast.service';
import { FormInputComponent } from '../../../../../shared/components/form-input/form-input.component';
import { FormSelectComponent } from '../../../../../shared/components/form-select/form-select.component';
import { LoadingButtonComponent } from '../../../../../shared/components/loading-button/loading-button.component';
import { FormSelectOption } from '../../../../../shared/models/form-select-option.model';
import { apiErrorMessage, toSelectOptions } from '../../../restaurants/restaurant-form.utils';
import { ADMIN_USER_TYPE_LABELS } from '../../admin-user-type.constants';
import { AdminUsersService } from '../../admin-users.service';
import { AdminUpdateUserRequest } from '../../models/admin-update-user-request.model';
import { AdminUser } from '../../models/admin-user.model';

/**
 * Edit user page — `/admin/users/:id/edit`.
 * Prefills from router state `user` when available, then refreshes via GET /Admin/GetUserById/{id}.
 * Saves via PUT /Admin/UpdateUser/{id} (passes optional `?addressId=` when present on the user).
 */
@Component({
  selector: 'app-admin-user-edit',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    FormInputComponent,
    FormSelectComponent,
    LoadingButtonComponent,
  ],
  templateUrl: './user-edit.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminUserEditComponent {
  private readonly _route = inject(ActivatedRoute);
  private readonly _router = inject(Router);
  private readonly _usersService = inject(AdminUsersService);
  private readonly _commonData = inject(CommonDateService);
  private readonly _toast = inject(ToastService);

  readonly userTypeOptions: FormSelectOption[] = [
    { value: USER_TYPES.owner, label: ADMIN_USER_TYPE_LABELS[USER_TYPES.owner] },
    { value: USER_TYPES.customer, label: ADMIN_USER_TYPE_LABELS[USER_TYPES.customer] },
    { value: USER_TYPES.admin, label: ADMIN_USER_TYPE_LABELS[USER_TYPES.admin] },
  ];

  readonly langOptions: FormSelectOption[] = [
    { value: 'ar', label: 'العربية' },
    { value: 'en', label: 'English' },
  ];

  readonly userId = signal<number>(0);
  readonly addressId = signal<number | null>(null);
  readonly isLoading = signal(false);
  readonly notFound = signal(false);
  readonly error = signal<string | null>(null);
  readonly saving = signal(false);

  readonly governmentOptions = signal<FormSelectOption[]>([]);
  readonly cityOptions = signal<FormSelectOption[]>([]);
  readonly loadingGovernments = signal(false);
  readonly loadingCities = signal(false);

  readonly customErrors = {
    mobile: {
      pattern: 'أدخل رقم هاتف صحيح',
    },
  };

  readonly form = inject(FormBuilder).nonNullable.group({
    userTypeId: [USER_TYPES.customer as number | null, Validators.required],
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    mobile: ['', [Validators.required, Validators.pattern(/^\+?[0-9\s-]{8,20}$/)]],
    defaultLang: ['ar', Validators.required],
    isInTop: [false],
    governmentId: [null as number | null, Validators.required],
    cityId: [{ value: null as number | null, disabled: true }, Validators.required],
    address: [''],
  });

  private _loadedFromState = false;

  constructor() {
    this.loadGovernments();

    this.form.controls.governmentId.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((govId) => this.loadCities(govId, null));

    const id = Number(this._route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(id) || id <= 0) {
      this.notFound.set(true);
      return;
    }

    this.userId.set(id);

    const stateUser = (history.state as { user?: AdminUser } | null)?.user;
    if (stateUser && stateUser.id === id) {
      this._loadedFromState = true;
      this.patchUser(stateUser);
    }

    this.loadUser();
  }

  loadUser(): void {
    const id = this.userId();
    if (!id) return;

    if (!this._loadedFromState) this.isLoading.set(true);
    this.error.set(null);
    this.notFound.set(false);

    this._usersService.getUserById(id).subscribe({
      next: (user) => {
        this.isLoading.set(false);
        if (!user) {
          if (!this._loadedFromState) this.notFound.set(true);
          return;
        }
        this.patchUser(user);
      },
      error: (err) => {
        console.error('Failed to load user:', err);
        this.isLoading.set(false);
        if (!this._loadedFromState) {
          if (err?.status === 404) {
            this.notFound.set(true);
          } else {
            this.error.set('تعذر تحميل بيانات المستخدم');
          }
        }
      },
    });
  }

  private patchUser(user: AdminUser): void {
    const govId = user.governmentId ? Number(user.governmentId) : null;
    const cityId = user.cityId ? Number(user.cityId) : null;
    const rawAddressId = Number(user.addressId);
    this.addressId.set(Number.isInteger(rawAddressId) && rawAddressId > 0 ? rawAddressId : null);

    this.form.patchValue(
      {
        userTypeId: user.userTypeId ?? USER_TYPES.customer,
        fullName: user.fullName?.trim() ?? '',
        email: user.email?.trim() ?? '',
        mobile: user.mobile?.trim() ?? '',
        defaultLang: user.defaultLang?.trim() || 'ar',
        isInTop: !!user.isInTop,
        governmentId: govId,
        address: user.address?.trim() ?? '',
      },
      { emitEvent: false },
    );

    if (govId) {
      this.loadCities(govId, cityId);
    } else {
      this.cityOptions.set([]);
      this.form.controls.cityId.setValue(null, { emitEvent: false });
      this.form.controls.cityId.disable({ emitEvent: false });
    }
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

  private loadCities(govId: number | string | null, selectedCityId: number | null): void {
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
        if (selectedCityId) {
          cityControl.setValue(selectedCityId, { emitEvent: false });
        }
      },
      error: (err) => {
        console.error('Failed to load cities:', err);
        this.loadingCities.set(false);
        this._toast.error('تعذر تحميل المدن');
      },
    });
  }

  save(): void {
    if (this.saving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this._toast.warning('يرجى إكمال الحقول المطلوبة بشكل صحيح');
      return;
    }

    const id = this.userId();
    const v = this.form.getRawValue();
    const payload: AdminUpdateUserRequest = {
      id,
      userTypeId: Number(v.userTypeId),
      fullName: v.fullName.trim(),
      email: v.email.trim(),
      mobile: v.mobile.trim(),
      defaultLang: v.defaultLang || 'ar',
      isInTop: !!v.isInTop,
      governmentId: Number(v.governmentId),
      cityId: Number(v.cityId),
      address: v.address.trim(),
    };

    this.saving.set(true);
    this._usersService.updateUser(id, payload, this.addressId()).subscribe({
      next: () => {
        this.saving.set(false);
        this._toast.success('تم تحديث بيانات المستخدم بنجاح');
        this._router.navigate(['/admin/users']);
      },
      error: (err) => {
        console.error('Failed to update user:', err);
        this.saving.set(false);
        this._toast.error(apiErrorMessage(err, 'تعذر تحديث بيانات المستخدم'));
      },
    });
  }
}

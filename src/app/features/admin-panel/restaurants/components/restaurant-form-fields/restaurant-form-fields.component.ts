import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable, startWith } from 'rxjs';
import { CommonDateService } from '../../../../../core/common-data/common-date';
import { DropdownItem } from '../../../../../core/models/dropdown-item.model';
import { ToastService } from '../../../../../core/services/toast.service';
import { FormInputComponent } from '../../../../../shared/components/form-input/form-input.component';
import { FormSelectComponent } from '../../../../../shared/components/form-select/form-select.component';
import { LoadingButtonComponent } from '../../../../../shared/components/loading-button/loading-button.component';
import { FormSelectOption } from '../../../../../shared/models/form-select-option.model';
import { RestaurantFormGroup } from '../../models/restaurant-form-group.model';
import { RestaurantMediaKind } from '../../models/restaurant-media-kind.model';
import { RestaurantMediaSelection } from '../../models/restaurant-media-selection.model';
import { toSelectOptions } from '../../restaurant-form.utils';
import { AdminRestaurantMediaFieldComponent } from '../restaurant-media-field/restaurant-media-field.component';

/**
 * The restaurant form body shared by the add page (restaurant-create) and the edit page
 * (restaurant-edit): media, branch data, GPS location and the save bar.
 * Owns the lookups (governments, cities, fields, order conditions) and the location helpers;
 * the pages own the form group, saving and file uploads.
 */
@Component({
  selector: 'app-restaurant-form-fields',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    FormInputComponent,
    FormSelectComponent,
    LoadingButtonComponent,
    AdminRestaurantMediaFieldComponent,
  ],
  templateUrl: './restaurant-form-fields.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class RestaurantFormFieldsComponent implements OnInit {
  private readonly _commonData = inject(CommonDateService);
  private readonly _toast = inject(ToastService);
  private readonly _destroyRef = inject(DestroyRef);

  readonly form = input.required<RestaurantFormGroup>();
  /** Edit mode: no owner fields, no cover upload, files are saved immediately. */
  readonly isEdit = input(false);
  /** Details view: every field and file action locked, no save bar (restaurant page until the edit icon). */
  readonly locked = input(false);
  readonly loading = input(false);
  readonly saving = input(false);
  readonly logo = input('');
  readonly pdf = input('');
  readonly cover = input('');
  readonly logoBusy = input(false);
  readonly pdfBusy = input(false);
  /** Edit: current working hours, shown next to the time fields. */
  readonly currentHours = input('');

  readonly submitted = output<void>();
  readonly fileSelected = output<RestaurantMediaSelection>();
  readonly fileRemoved = output<RestaurantMediaKind>();

  readonly governmentOptions = signal<FormSelectOption[]>([]);
  readonly cityOptions = signal<FormSelectOption[]>([]);
  readonly fieldOptions = signal<FormSelectOption[]>([]);
  readonly orderConditionOptions = signal<FormSelectOption[]>([]);

  /** True while the browser geolocation request runs. */
  readonly locating = signal(false);

  /** Name + coordinates as signals for the location preview (the page is zoneless/OnPush). */
  private readonly _clientName = signal('');
  private readonly _lat = signal('');
  private readonly _lng = signal('');

  /** Valid lat/lng from the form, or null while either is missing/invalid/out of range. */
  readonly coords = computed(() => {
    const latitude = this._lat().trim();
    const longitude = this._lng().trim();
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (!latitude || !longitude || isNaN(lat) || isNaN(lng)) return null;
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
    return { lat, lng };
  });
  readonly pinLabel = computed(() => this._clientName().trim() || 'موقع الفرع');
  readonly googleMapsUrl = computed(() => {
    const c = this.coords();
    return c ? `https://www.google.com/maps?q=${c.lat},${c.lng}` : '';
  });

  readonly coordinateErrors = { pattern: 'أدخل رقمًا صحيحًا مثل 30.0444' };
  readonly userIdErrors = {
    required: 'رقم المالك مطلوب',
    pattern: 'أدخل رقم مستخدم صحيح',
  };

  ngOnInit(): void {
    const form = this.form();

    form.valueChanges
      .pipe(startWith(form.getRawValue()), takeUntilDestroyed(this._destroyRef))
      .subscribe(() => {
        const v = form.getRawValue();
        this._clientName.set(v.clientName);
        this._lat.set(v.latitude);
        this._lng.set(v.longitude);
      });

    // A new government clears the city and loads its cities. Pages patch governmentId before
    // cityId (same patchValue call), so the restored city is set after this runs.
    form.controls.governmentId.valueChanges
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe((id) => {
        form.controls.cityId.setValue(null);
        this.loadCities(id);
      });
    this.loadCities(form.controls.governmentId.value);

    this.loadLookup(this._commonData.getGovernments(), this.governmentOptions, 'governments');
    this.loadLookup(this._commonData.getFields(), this.fieldOptions, 'fields');
    this.loadLookup(
      this._commonData.getOrderConditions(),
      this.orderConditionOptions,
      'order conditions',
    );
  }

  /** Fills latitude/longitude from the browser (useful when the admin is at the branch). */
  useCurrentLocation(): void {
    if (this.locating()) return;
    if (!('geolocation' in navigator)) {
      this._toast.warning('المتصفح لا يدعم تحديد الموقع');
      return;
    }
    this.locating.set(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        this.locating.set(false);
        const form = this.form();
        form.patchValue({
          latitude: coords.latitude.toFixed(6),
          longitude: coords.longitude.toFixed(6),
        });
        form.controls.latitude.markAsDirty();
        form.controls.longitude.markAsDirty();
      },
      (err) => {
        this.locating.set(false);
        this._toast.error(
          err.code === err.PERMISSION_DENIED
            ? 'تم رفض إذن الوصول للموقع'
            : 'تعذر تحديد موقعك الحالي',
        );
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  private loadCities(governmentId: number | null): void {
    this.cityOptions.set([]);
    if (!governmentId) return;
    this._commonData.getCitiesByGovernmentId(Number(governmentId)).subscribe({
      next: (list) => this.cityOptions.set(toSelectOptions(list)),
      error: (err) => console.error('Failed to load cities:', err),
    });
  }

  private loadLookup(
    source: Observable<DropdownItem[]>,
    target: { set(value: FormSelectOption[]): void },
    name: string,
  ): void {
    source.subscribe({
      next: (list) => target.set(toSelectOptions(list)),
      error: (err) => console.error(`Failed to load ${name}:`, err),
    });
  }
}

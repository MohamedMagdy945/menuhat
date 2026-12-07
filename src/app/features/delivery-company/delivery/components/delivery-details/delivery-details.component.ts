import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ToastService } from '../../../../../core/services/toast.service';
import { resolveAdminFileUrl } from '../../../../admin-panel/utils/admin-file-url';
import {
  DRIVER_DOCUMENTS,
  apiErrorMessage,
  driverInitials,
  formatDriverDate,
} from '../../delivery-driver.utils';
import { DeliveryDriversService } from '../../delivery-drivers.service';
import { DeliveryDriver } from '../../models/delivery-driver.model';
import { DeleteDriverDialogComponent } from '../delete-driver-dialog/delete-driver-dialog.component';

/**
 * `/delivery-company/delivery/:id` — one driver (GET /DeliveryCompany/drivers/{id}): info, documents,
 * edit and delete. Shows the row passed in router state first, then refreshes from the API.
 */
@Component({
  selector: 'app-delivery-details',
  imports: [RouterLink, DeleteDriverDialogComponent],
  templateUrl: './delivery-details.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'preview.set(null)' },
})
export class DeliveryDetailsComponent {
  private readonly _drivers = inject(DeliveryDriversService);
  private readonly _router = inject(Router);
  private readonly _toast = inject(ToastService);

  readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  readonly driver = signal<DeliveryDriver | null>(
    (this._router.getCurrentNavigation()?.extras.state?.['driver'] as DeliveryDriver) ?? null,
  );
  readonly isLoading = signal(!this.driver());
  readonly notFound = signal(false);
  readonly showDelete = signal(false);
  readonly isDeleting = signal(false);
  /** Full-size document preview. */
  readonly preview = signal<{ url: string; label: string } | null>(null);

  readonly initials = computed(() => driverInitials(this.driver()?.nameAr));
  readonly createdAt = computed(() => formatDriverDate(this.driver()?.createDate));

  readonly info = computed(() => {
    const d = this.driver();
    if (!d) return [];
    return [
      { icon: 'translate', label: 'الاسم بالإنجليزية', value: d.nameEn, ltr: true },
      { icon: 'call', label: 'رقم الهاتف', value: d.phone, ltr: true, tel: true },
      { icon: 'alternate_email', label: 'اسم المستخدم', value: d.username, ltr: true },
      { icon: 'badge', label: 'الرقم القومي', value: d.nationalId, ltr: true },
      { icon: 'id_card', label: 'رقم رخصة القيادة', value: d.drivingLicenseNumber, ltr: true },
      { icon: 'two_wheeler', label: 'رقم المركبة', value: d.vehicleNumber, ltr: true },
      { icon: 'location_on', label: 'مكان إيصال الضمان', value: d.guaranteeFormLocation },
      { icon: 'calendar_month', label: 'تاريخ الإضافة', value: this.createdAt() },
    ];
  });

  readonly documents = computed(() => {
    const d = this.driver();
    return DRIVER_DOCUMENTS.map((doc) => ({
      ...doc,
      url: resolveAdminFileUrl(d?.[doc.key]),
    }));
  });
  readonly documentsCount = computed(() => this.documents().filter((d) => d.url).length);

  constructor() {
    if (!Number.isFinite(this.id) || this.id <= 0) {
      this._router.navigate(['/delivery-company/delivery']);
      return;
    }
    this.load();
  }

  load(): void {
    if (!this.driver()) this.isLoading.set(true);
    this._drivers.getDriver(this.id).subscribe({
      next: (d) => {
        this.isLoading.set(false);
        if (d) this.driver.set(d);
        else if (!this.driver()) this.notFound.set(true);
      },
      error: () => {
        this.isLoading.set(false);
        if (!this.driver()) this.notFound.set(true);
      },
    });
  }

  confirmDelete(): void {
    if (this.isDeleting()) return;
    this.isDeleting.set(true);
    this._drivers.delete(this.id).subscribe({
      next: () => {
        this.isDeleting.set(false);
        this._toast.success('تم حذف المندوب');
        this._router.navigate(['/delivery-company/delivery']);
      },
      error: (err) => {
        this.isDeleting.set(false);
        this._toast.error(apiErrorMessage(err, 'تعذر حذف المندوب'));
      },
    });
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (!img.src.endsWith('/images/default.png')) img.src = '/images/default.png';
  }
}

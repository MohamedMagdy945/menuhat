import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { resolveAdminFileUrl } from '../../admin-panel/utils/admin-file-url';
import { driverInitials } from '../delivery/delivery-driver.utils';
import { DeliveryCompanyProfileService } from './delivery-company-profile.service';
import { DeliveryCompanyProfile } from './models/delivery-company-profile.model';

/** `/delivery-company/profile` — the signed-in company's data (GET /DeliveryCompany/profile). */
@Component({
  selector: 'app-delivery-company-profile',
  templateUrl: './delivery-company-profile.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeliveryCompanyProfileComponent {
  private readonly _profile = inject(DeliveryCompanyProfileService);

  readonly profile = signal<DeliveryCompanyProfile | null>(null);
  readonly isLoading = signal(true);
  readonly hasError = signal(false);
  readonly logoFailed = signal(false);

  readonly name = computed(() => {
    const p = this.profile();
    return p?.nameAr?.trim() || p?.nameEn?.trim() || 'شركة التوصيل';
  });
  readonly initials = computed(() => driverInitials(this.name()));
  readonly logoUrl = computed(() => resolveAdminFileUrl(this.profile()?.logoUrl));

  readonly info = computed(() => {
    const p = this.profile();
    if (!p) return [];
    return [
      { icon: 'translate', label: 'الاسم بالعربية', value: p.nameAr },
      { icon: 'translate', label: 'الاسم بالإنجليزية', value: p.nameEn, ltr: true },
      { icon: 'alternate_email', label: 'اسم المستخدم', value: p.userName, ltr: true },
      { icon: 'mail', label: 'البريد الإلكتروني', value: p.email, ltr: true, mail: true },
      { icon: 'call', label: 'رقم التواصل', value: p.contactPhone, ltr: true, tel: true },
      {
        icon: 'language',
        label: 'الموقع الإلكتروني',
        value: p.baseWebsiteUrl,
        ltr: true,
        link: true,
      },
    ];
  });

  readonly legal = computed(() => {
    const p = this.profile();
    if (!p) return [];
    return [
      { icon: 'receipt', label: 'الرقم الضريبي', value: p.taxNumber },
      { icon: 'description', label: 'السجل التجاري', value: p.commercialRegister },
    ];
  });

  constructor() {
    this.load();
  }

  load(): void {
    this.isLoading.set(true);
    this.hasError.set(false);
    this._profile.getProfile().subscribe({
      next: (p) => {
        this.isLoading.set(false);
        this.logoFailed.set(false);
        this.profile.set(p);
        if (!p) this.hasError.set(true);
      },
      error: () => {
        this.isLoading.set(false);
        this.hasError.set(true);
      },
    });
  }
}

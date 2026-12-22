import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ToastService } from '../../../../../core/services/toast.service';
import { ConfirmModalComponent } from '../../../../../shared/components/confirm-modal/confirm-modal.component';
import { AdminDetailSection } from '../../../restaurants/models/admin-detail-section.model';
import { apiErrorMessage } from '../../../restaurants/restaurant-form.utils';
import { resolveAdminFileUrl } from '../../../utils/admin-file-url';
import { AdminDeliveryCompaniesService } from '../../admin-delivery-companies.service';
import { AdminDeliveryCompany } from '../../models/admin-delivery-company.model';

/**
 * Admin delivery company details — `/admin/delivery-companies/:id`.
 * Prefills from router state `company` when available, then refreshes via
 * GET /Admin/GetDeliveryCompanyById/{id}.
 */
@Component({
  selector: 'app-admin-delivery-company-details',
  imports: [RouterLink, ConfirmModalComponent],
  templateUrl: './delivery-company-details.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class AdminDeliveryCompanyDetailsComponent {
  private readonly _service = inject(AdminDeliveryCompaniesService);
  private readonly _toast = inject(ToastService);
  private readonly _router = inject(Router);

  readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
  readonly emptyLabel = 'غير محدد';

  readonly company = signal<AdminDeliveryCompany | null>(null);
  readonly isLoading = signal(true);
  readonly notFound = signal(false);
  readonly error = signal<string | null>(null);
  readonly logoBroken = signal(false);

  readonly toggling = signal(false);
  readonly restoring = signal(false);
  readonly deleting = signal(false);
  readonly confirmDeleteOpen = signal(false);

  readonly name = computed(() => {
    const c = this.company();
    return clean(c?.nameAr) || clean(c?.nameEn) || (c ? `شركة #${c.id}` : this.emptyLabel);
  });

  readonly logoUrl = computed(() => {
    const path = this.company()?.logoUrl;
    return this.logoBroken() || !path ? '' : resolveAdminFileUrl(path);
  });

  readonly websiteHref = computed(() => {
    const v = clean(this.company()?.baseWebsiteUrl);
    if (!v) return '';
    return v.startsWith('http://') || v.startsWith('https://') ? v : `https://${v}`;
  });

  readonly sections = computed<AdminDetailSection[]>(() => {
    const c = this.company();
    if (!c) return [];
    return [
      {
        title: 'بيانات التواصل',
        icon: 'contact_phone',
        fields: [
          { label: 'هاتف التواصل', value: clean(c.contactPhone), ltr: true },
          { label: 'هاتف الإدارة', value: clean(c.adminPhone), ltr: true },
          { label: 'البريد الإلكتروني', value: clean(c.email), ltr: true },
          { label: 'رابط الموقع', value: clean(c.baseWebsiteUrl), ltr: true },
        ],
      },
      {
        title: 'بيانات الشركة والحساب',
        icon: 'local_shipping',
        fields: [
          { label: 'رقم الشركة', value: `#${c.id}`, ltr: true },
          { label: 'اسم المستخدم', value: clean(c.userName), ltr: true },
          { label: 'الاسم بالعربية', value: clean(c.nameAr) },
          { label: 'الاسم بالإنجليزية', value: clean(c.nameEn), ltr: true },
          { label: 'الرقم الضريبي', value: clean(c.taxNumber), ltr: true },
          { label: 'السجل التجاري', value: clean(c.commercialRegister), ltr: true },
          { label: 'نوع الربط', value: String(c.integrationType ?? 0), ltr: true },
          { label: 'تاريخ الإنشاء', value: formatDate(c.createdAt) },
        ],
      },
    ];
  });

  readonly deleteMessage = computed(
    () => `هل أنت متأكد من حذف شركة "${this.name()}"؟ يمكنك استعادتها لاحقاً.`,
  );

  private _loadedFromState = false;

  constructor() {
    if (!Number.isInteger(this.id) || this.id <= 0) {
      this.isLoading.set(false);
      this.notFound.set(true);
      return;
    }

    const stateCompany = (history.state as { company?: AdminDeliveryCompany } | null)?.company;
    if (stateCompany && stateCompany.id === this.id) {
      this._loadedFromState = true;
      this.company.set(stateCompany);
      this.isLoading.set(false);
    }

    this.load();
  }

  load(): void {
    if (!Number.isInteger(this.id) || this.id <= 0) {
      this.isLoading.set(false);
      this.notFound.set(true);
      return;
    }

    if (!this._loadedFromState) this.isLoading.set(true);
    this.error.set(null);
    this.notFound.set(false);

    this._service.getById(this.id).subscribe({
      next: (data) => {
        this.isLoading.set(false);
        if (!data) {
          if (!this._loadedFromState) this.notFound.set(true);
          return;
        }
        this.logoBroken.set(false);
        this.company.set(data);
      },
      error: (err) => {
        console.error('Failed to load delivery company:', err);
        this.isLoading.set(false);
        if (!this._loadedFromState) {
          if (err?.status === 404) this.notFound.set(true);
          else this.error.set('تعذر تحميل بيانات شركة التوصيل');
        }
      },
    });
  }

  toggleActive(): void {
    const c = this.company();
    if (!c || this.toggling()) return;
    this.toggling.set(true);

    this._service.toggleActive(c.id).subscribe({
      next: () => {
        this.toggling.set(false);
        this.company.update((cur) => (cur ? { ...cur, isActive: !cur.isActive } : cur));
        this._toast.success(c.isActive ? 'تم تعطيل الشركة بنجاح' : 'تم تفعيل الشركة بنجاح');
      },
      error: (err) => {
        console.error('Failed to toggle delivery company:', err);
        this.toggling.set(false);
        this._toast.error(apiErrorMessage(err, 'تعذر تغيير حالة الشركة'));
      },
    });
  }

  restore(): void {
    const c = this.company();
    if (!c || this.restoring()) return;
    this.restoring.set(true);

    this._service.restore(c.id).subscribe({
      next: () => {
        this.restoring.set(false);
        this._toast.success('تمت استعادة شركة التوصيل');
        this.load();
      },
      error: (err) => {
        console.error('Failed to restore delivery company:', err);
        this.restoring.set(false);
        this._toast.error(apiErrorMessage(err, 'تعذر استعادة شركة التوصيل'));
      },
    });
  }

  deleteCompany(): void {
    if (this.deleting()) return;
    this.deleting.set(true);

    this._service.delete(this.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.confirmDeleteOpen.set(false);
        this._toast.success('تم حذف شركة التوصيل');
        this._router.navigate(['/admin/delivery-companies']);
      },
      error: (err) => {
        console.error('Failed to delete delivery company:', err);
        this.deleting.set(false);
        this.confirmDeleteOpen.set(false);
        this._toast.error(apiErrorMessage(err, 'تعذر حذف شركة التوصيل'));
      },
    });
  }
}

function clean(value: string | null | undefined): string | null {
  const v = value?.trim();
  return v && v !== 'string' ? v : null;
}

function formatDate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const d = new Date(raw);
  if (isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat('ar-EG', { dateStyle: 'medium' }).format(d);
}

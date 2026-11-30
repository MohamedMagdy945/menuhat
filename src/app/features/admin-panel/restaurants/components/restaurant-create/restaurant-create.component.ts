import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ToastService } from '../../../../../core/services/toast.service';
import { AdminRestaurantsService } from '../../admin-restaurants.service';
import { RestaurantMediaKind } from '../../models/restaurant-media-kind.model';
import { RestaurantMediaSelection } from '../../models/restaurant-media-selection.model';
import {
  apiErrorMessage,
  createRestaurantForm,
  readFileAsDataUrl,
  restaurantFileProblem,
  restaurantRequestBody,
} from '../../restaurant-form.utils';
import { RestaurantFormFieldsComponent } from '../restaurant-form-fields/restaurant-form-fields.component';

/**
 * Add restaurant page — `/admin/restaurants/new`.
 * GET /Admin/PreparedForInsertMenu (next number) → POST /Admin/PostMenu with the logo, cover and
 * menu PDF in the body (data URLs). Same design as the edit page via app-restaurant-form-fields.
 */
@Component({
  selector: 'app-restaurant-create',
  imports: [RouterLink, RestaurantFormFieldsComponent],
  templateUrl: './restaurant-create.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RestaurantCreateComponent implements OnInit {
  private readonly _restaurantsService = inject(AdminRestaurantsService);
  private readonly _toast = inject(ToastService);
  private readonly _router = inject(Router);

  readonly form = createRestaurantForm(inject(FormBuilder), true);

  readonly isSaving = signal(false);
  /** Next menu number from PreparedForInsertMenu. */
  readonly nextNumber = signal<number | null>(null);

  /** Picked files as data URLs; sent with PostMenu. */
  readonly logo = signal('');
  readonly pdf = signal('');
  readonly cover = signal('');

  ngOnInit(): void {
    this._restaurantsService.getPreparedInsert().subscribe({
      next: (res) => this.nextNumber.set(res?.rank ?? null),
      error: (err) => console.error('Failed to prepare menu insert:', err),
    });
  }

  save(): void {
    if (this.isSaving()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this._toast.warning('يرجى ملء جميع الحقول المطلوبة بشكل صحيح');
      return;
    }

    const v = this.form.getRawValue();
    this.isSaving.set(true);
    this._restaurantsService
      .createMenu({
        ...restaurantRequestBody(this.form),
        userId: Number(v.userId),
        isVisable: v.isVisable,
        logoURL: this.logo() ? { base64String: this.logo() } : null,
        pdfURL: this.pdf() ? { base64String: this.pdf() } : null,
        coverURL: this.cover() ? { base64String: this.cover() } : null,
        deliveryCompanies: [],
      })
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          this._toast.success('تم إضافة المطعم بنجاح');
          this._router.navigate(['/admin/restaurants']);
        },
        error: (err) => {
          console.error('Failed to create menu:', err);
          this.isSaving.set(false);
          this._toast.error(apiErrorMessage(err, 'تعذر إضافة المطعم'));
        },
      });
  }

  async onFileSelected({ kind, file }: RestaurantMediaSelection): Promise<void> {
    const problem = restaurantFileProblem(kind, file);
    if (problem) {
      this._toast.warning(problem);
      return;
    }
    try {
      this.slot(kind).set(await readFileAsDataUrl(file));
    } catch {
      this._toast.error('تعذر قراءة الملف');
    }
  }

  onFileRemoved(kind: RestaurantMediaKind): void {
    this.slot(kind).set('');
  }

  private slot(kind: RestaurantMediaKind) {
    return kind === 'logo' ? this.logo : kind === 'pdf' ? this.pdf : this.cover;
  }
}

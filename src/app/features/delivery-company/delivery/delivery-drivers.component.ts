import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged, switchMap, tap, catchError, of } from 'rxjs';
import { ToastService } from '../../../core/services/toast.service';
import { DeleteDriverDialogComponent } from './components/delete-driver-dialog/delete-driver-dialog.component';
import { DeliveryDriverCardComponent } from './components/delivery-driver-card/delivery-driver-card.component';
import { apiErrorMessage } from './delivery-driver.utils';
import { DeliveryDriversService } from './delivery-drivers.service';
import { DeliveryDriver } from './models/delivery-driver.model';

/** `/delivery-company/delivery` — the company's drivers (GET /DeliveryCompany/drivers?search=). */
@Component({
  selector: 'app-delivery-drivers',
  imports: [RouterLink, DeleteDriverDialogComponent, DeliveryDriverCardComponent],
  templateUrl: './delivery-drivers.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeliveryDriversComponent {
  private readonly _drivers = inject(DeliveryDriversService);
  private readonly _toast = inject(ToastService);
  private readonly _destroyRef = inject(DestroyRef);
  private readonly _search$ = new Subject<string>();

  readonly drivers = signal<DeliveryDriver[]>([]);
  readonly search = signal('');
  readonly isLoading = signal(true);
  readonly hasError = signal(false);
  /** Driver waiting for delete confirmation. */
  readonly toDelete = signal<DeliveryDriver | null>(null);
  readonly isDeleting = signal(false);

  constructor() {
    this._search$
      .pipe(
        debounceTime(350),
        distinctUntilChanged(),
        tap(() => {
          this.isLoading.set(true);
          this.hasError.set(false);
        }),
        switchMap((term) =>
          this._drivers.getDrivers(term).pipe(
            catchError(() => {
              this.hasError.set(true);
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((list) => {
        if (list) this.drivers.set(list);
        this.isLoading.set(false);
      });
    this.load();
  }

  onSearch(value: string): void {
    this.search.set(value);
    this._search$.next(value.trim());
  }

  /** Immediate (re)load with the current search. */
  load(): void {
    this.isLoading.set(true);
    this.hasError.set(false);
    this._drivers
      .getDrivers(this.search())
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe({
        next: (list) => {
          this.drivers.set(list);
          this.isLoading.set(false);
        },
        error: () => {
          this.hasError.set(true);
          this.isLoading.set(false);
        },
      });
  }

  confirmDelete(): void {
    const driver = this.toDelete();
    if (!driver || this.isDeleting()) return;
    this.isDeleting.set(true);
    this._drivers.delete(driver.id).subscribe({
      next: (res) => {
        this.isDeleting.set(false);
        this.toDelete.set(null);
        this.drivers.update((list) => list.filter((d) => d.id !== driver.id));
        this._toast.success(
          res?.message && res.message !== 'Success' ? res.message : 'تم حذف المندوب',
        );
      },
      error: (err) => {
        this.isDeleting.set(false);
        this._toast.error(apiErrorMessage(err, 'تعذر حذف المندوب'));
      },
    });
  }
}

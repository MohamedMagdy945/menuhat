import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { driverInitials } from '../../delivery-driver.utils';
import { DeliveryDriver } from '../../models/delivery-driver.model';

/** One driver in the المناديب grid: opens its details on click, edit link, asks the parent to delete. */
@Component({
  selector: 'app-delivery-driver-card',
  imports: [RouterLink],
  templateUrl: './delivery-driver-card.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class DeliveryDriverCardComponent {
  private readonly _router = inject(Router);

  readonly driver = input.required<DeliveryDriver>();
  /** Delete pressed — the parent shows the confirmation dialog. */
  readonly delete = output<DeliveryDriver>();

  readonly initials = computed(() => driverInitials(this.driver().nameAr));

  openDetails(event?: Event): void {
    if ((event?.target as HTMLElement | null)?.closest('button, a')) return;
    const driver = this.driver();
    this._router.navigate(['/delivery-company/delivery', driver.id], { state: { driver } });
  }
}

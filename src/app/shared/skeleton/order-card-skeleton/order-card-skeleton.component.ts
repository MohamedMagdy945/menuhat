import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Placeholder with the same shape as the my-orders order card, shown while orders load. */
@Component({
  selector: 'app-order-card-skeleton',
  templateUrl: './order-card-skeleton.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', class: 'block' },
})
export class OrderCardSkeletonComponent {}

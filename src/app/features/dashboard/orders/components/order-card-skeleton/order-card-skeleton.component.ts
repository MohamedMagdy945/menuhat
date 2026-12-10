import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Placeholder with the same shape as the owner order card, shown while orders load. */
@Component({
  selector: 'app-owner-order-card-skeleton',
  templateUrl: './order-card-skeleton.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', class: 'block' },
})
export class OwnerOrderCardSkeletonComponent {}

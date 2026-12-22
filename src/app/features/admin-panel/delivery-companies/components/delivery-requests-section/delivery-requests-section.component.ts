import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { AdminDeliveryRequest } from '../../models/admin-delivery-request.model';

/**
 * Pending delivery-company registration requests section, used inside
 * `/admin/delivery-companies` («طلبات التسجيل» tab).
 */
@Component({
  selector: 'app-delivery-requests-section',
  imports: [DatePipe],
  templateUrl: './delivery-requests-section.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class DeliveryRequestsSectionComponent {
  readonly requests = input.required<AdminDeliveryRequest[]>();
  readonly isLoading = input(false);
  readonly error = input<string | null>(null);
  readonly reviewingId = input<number | null>(null);

  readonly refresh = output<void>();
  readonly approve = output<AdminDeliveryRequest>();

  cleanValue(value: string | null | undefined): string | null {
    const v = value?.trim();
    return v && v !== 'string' ? v : null;
  }
}

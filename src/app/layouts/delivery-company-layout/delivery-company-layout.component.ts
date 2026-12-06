import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { DeliveryCompanySidebarComponent } from './components/delivery-company-sidebar/delivery-company-sidebar.component';

/** Shell of the delivery companies area (`/delivery-company/**`): sidebar + page outlet. */
@Component({
  selector: 'app-delivery-company-layout',
  imports: [RouterOutlet, DeliveryCompanySidebarComponent],
  templateUrl: './delivery-company-layout.component.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeliveryCompanyLayoutComponent {
  /** Whether the sidebar drawer is open on small screens. */
  readonly isMobileOpen = signal(false);

  openMobile(): void {
    this.isMobileOpen.set(true);
  }

  closeMobile(): void {
    this.isMobileOpen.set(false);
  }
}

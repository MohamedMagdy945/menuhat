import { Injectable, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';

import { CustomerDrawerPanel } from '../models/customer-drawer-panel.model';
import { DropdownStateService } from './dropdown-state.service';
import { UserDataService } from './userData.service';

/**
 * State of the single customer side drawer (cart / favorites / notifications).
 * The drawer itself is mounted once in the main layout; triggers only call `open` / `toggle`.
 */
@Injectable({ providedIn: 'root' })
export class CustomerDrawerService {
  private readonly _router = inject(Router);
  private readonly _userData = inject(UserDataService);
  private readonly _dropdownState = inject(DropdownStateService);

  /** The panel shown in the drawer; null = drawer closed. */
  readonly activePanel = signal<CustomerDrawerPanel | null>(null);
  readonly isOpen = computed(() => this.activePanel() !== null);

  constructor() {
    // Root singleton: lives as long as the app, so the subscription needs no teardown.
    this._router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) this.close();
    });
  }

  /** Opens the drawer on a panel. Guests are sent to the login page instead. */
  open(panel: CustomerDrawerPanel): void {
    if (!this._userData.getToken()) {
      this.close();
      this._router.navigate(['/login']);
      return;
    }
    this._dropdownState.closeAll();
    this.activePanel.set(panel);
  }

  toggle(panel: CustomerDrawerPanel): void {
    if (this.activePanel() === panel) {
      this.close();
    } else {
      this.open(panel);
    }
  }

  close(): void {
    this.activePanel.set(null);
  }
}

import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LocationSelectorComponent } from '../../../../shared/components/location-selector/location-selector.component';
import { CustomerDrawerTriggerComponent } from '../../../../features/shared/components/customer-drawer-trigger/customer-drawer-trigger.component';
import { AccountDropdownComponent } from '../../../../features/home/components/account-dropdown/account-dropdown.component';
import { SearchBarComponent } from '../../../../features/search/components/search-bar/search-bar.component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    RouterLinkActive,
    LocationSelectorComponent,
    CustomerDrawerTriggerComponent,
    AccountDropdownComponent,
    SearchBarComponent,
  ],
  selector: 'app-desktop-navbar',
  styleUrl: './desktop-navbar.component.css',
  templateUrl: './desktop-navbar.component.html',
})
export class DesktopNavbarComponent {}

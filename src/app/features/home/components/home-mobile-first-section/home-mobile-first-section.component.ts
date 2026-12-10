import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UserDataService } from '../../../../core/services/userData.service';
import { CustomerDrawerTriggerComponent } from '../../../shared/components/customer-drawer-trigger/customer-drawer-trigger.component';
import { SearchBarComponent } from '../../../search/components/search-bar/search-bar.component';

@Component({
  selector: 'app-home-mobile-first-section',
  imports: [RouterLink, CustomerDrawerTriggerComponent, SearchBarComponent],
  templateUrl: './home-mobile-first-section.component.html',
  styleUrl: './home-mobile-first-section.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeMobileFirstSection {
  private readonly _userDataService = inject(UserDataService);

  // Displays user's name or fallback to design mock name
  readonly userName = computed<string>(() => {
    return this._userDataService.getUserFullName() || 'عبدو حتاكه';
  });
}

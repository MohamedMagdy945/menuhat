import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FormSelectComponent } from '../../../../../shared/components/form-select/form-select.component';
import { SearchInputComponent } from '../../../../../shared/components/search-input/search-input.component';
import { FormSelectOption } from '../../../../../shared/models/form-select-option.model';

/** Unified search + governorate/city filter toolbar shared by active and deleted admin restaurants. */
@Component({
  selector: 'app-admin-restaurant-filters',
  imports: [FormsModule, SearchInputComponent, FormSelectComponent],
  templateUrl: './restaurant-filters.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminRestaurantFiltersComponent {
  readonly search = input.required<string>();
  readonly placeholder = input('ابحث باسم المطعم...');
  readonly loading = input(false);
  readonly governmentId = input<number | null>(null);
  readonly cityId = input<number | null>(null);
  readonly governmentOptions = input.required<FormSelectOption[]>();
  readonly cityOptions = input.required<FormSelectOption[]>();
  readonly hasFilters = input(false);

  readonly searchChange = output<string>();
  readonly governmentChange = output<number | null>();
  readonly cityChange = output<number | null>();
  readonly clear = output<void>();
}

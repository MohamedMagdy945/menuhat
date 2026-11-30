import { FormControl, FormGroup } from '@angular/forms';

/** Add / edit restaurant form (see createRestaurantForm in restaurant-form.utils.ts). */
export type RestaurantFormGroup = FormGroup<{
  userId: FormControl<string>;
  clientName: FormControl<string>;
  clientName_En: FormControl<string>;
  governmentId: FormControl<number | null>;
  cityId: FormControl<number | null>;
  address: FormControl<string>;
  address_En: FormControl<string>;
  latitude: FormControl<string>;
  longitude: FormControl<string>;
  fieldId: FormControl<number | null>;
  orderConditionId: FormControl<number | null>;
  fromTime: FormControl<string>;
  toTime: FormControl<string>;
  notes: FormControl<string>;
  isVisable: FormControl<boolean>;
}>;

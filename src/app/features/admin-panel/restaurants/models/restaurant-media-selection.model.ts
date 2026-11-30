import { RestaurantMediaKind } from './restaurant-media-kind.model';

/** A file picked / dropped in one of the restaurant media fields. */
export interface RestaurantMediaSelection {
  kind: RestaurantMediaKind;
  file: File;
}

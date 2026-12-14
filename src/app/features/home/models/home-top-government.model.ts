import { Restaurant } from '../../restaurants/models/restaurant.model';

/** One government of GET /EMHome/GetAllTop `topGovAndCity`, with its top restaurants. */
export interface HomeTopGovernment {
  id: number;
  name_Ar: string;
  name_En: string;
  details: Restaurant[];
}

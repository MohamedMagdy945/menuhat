import { Restaurant } from '../../restaurants/models/restaurant.model';
import { HomeTopGovernment } from './home-top-government.model';

/** GET /EMHome/GetAllTop — every home restaurant section in one response. */
export interface HomeTopResponse {
  topTrends: Restaurant[] | null;
  topNearest: Restaurant[] | null;
  topVisits: Restaurant[] | null;
  topRates: Restaurant[] | null;
  topGovAndCity: HomeTopGovernment[] | null;
}

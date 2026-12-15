import { DateFilterType } from '../../../../shared/models/date-filter-type.model';

/** Query of GET /Reports/DailyMenuOrders (SortField=id is always sent). */
export interface DailyMenuOrdersQuery {
  /** Omitted when 'None' (الكل). */
  dateFilter: DateFilterType;
  pageNumber: number;
  pageSize: number;
}

/** Filters + paging for GET /MenusOrders/GetAllOrder{serial}. */
export interface OrdersQuery {
  page: number;
  pageSize: number;
  search: string;
  /** Order status id from /CommonData/FillMenuOrderStatusDropdown; null = all. */
  status: number | null;
  /** Only today's orders (`currentdate=true`). */
  today: boolean;
}

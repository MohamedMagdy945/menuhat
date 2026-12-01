/** Scope of GET /Admin/GetAllOrders — one restaurant (MenuId) or one customer (UserId). */
export interface AdminOrdersFilter {
  menuId?: number;
  userId?: number;
}

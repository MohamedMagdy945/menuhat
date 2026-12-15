export interface MenuItemSize {
  id: string;
  nameAr: string;
  nameEn: string;
  price: number | null;
  /** Backend id when editing an existing product (undefined = new row, sent as 0). */
  serverId?: number;
}

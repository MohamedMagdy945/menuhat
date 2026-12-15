/** One addition row in the add-product form (e.g. جبنة إضافية +10 ج.م). */
export interface MenuItemAddition {
  /** Local row key only (not sent). */
  id: string;
  nameAr: string;
  nameEn: string;
  price: number | null;
  /** Backend id when editing an existing product (undefined = new row, sent as 0). */
  serverId?: number;
}

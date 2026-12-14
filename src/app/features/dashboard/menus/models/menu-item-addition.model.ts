/** One addition row in the add-product form (e.g. جبنة إضافية +10 ج.م). */
export interface MenuItemAddition {
  /** Local row key only (not sent). */
  id: string;
  nameAr: string;
  nameEn: string;
  price: number | null;
}

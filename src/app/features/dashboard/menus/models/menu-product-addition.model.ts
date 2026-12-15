/** Optional add-on of a product (`additions[]` of GET /MenuProducts), e.g. جبنة إضافية +10 ج.م. */
export interface MenuProductAddition {
  id: number;
  name: string;
  name_En?: string | null;
  price: number;
}

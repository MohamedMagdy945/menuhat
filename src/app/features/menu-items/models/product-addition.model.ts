/** Optional add-on of a product (`additions[]` on menu products), e.g. شاليمو +5 ج.م. */
export interface ProductAddition {
  id: number;
  name: string;
  name_En: string | null;
  price: number;
}

/** One item of `additions` in POST /MenuProducts/AddMenuProduct (same fields the product GET returns). */
export interface AddMenuProductAdditionPayload {
  /** 0 = new addition. */
  id: number;
  name: string;
  name_En: string;
  price: number;
}

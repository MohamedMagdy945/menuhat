import { CartItemAddition } from '../models/cart-item-addition.model';
import { CartMenuItem } from '../models/cart-menu-item.model';
import { CartMenuResponse } from '../models/cart-menu-response.model';
import { CartRawResponse } from '../models/cart-raw-response.model';

/**
 * GET /CartMenus/GetCartsByUserId groups lines by restaurant (`result[].products[]`); the app
 * works on a flat list of lines carrying their restaurant fields. Already-flat bodies pass through.
 */
export function flattenCart(res: CartRawResponse | CartMenuResponse | null): CartMenuResponse {
  const groups = (res?.result ?? []) as unknown[];
  const isGrouped = groups.some((g) => Array.isArray((g as { products?: unknown }).products));
  if (!isGrouped) return (res as CartMenuResponse) ?? { result: [], totalCount: 0, totalPrice: 0 };

  let rowNo = 0;
  const result: CartMenuItem[] = (res as CartRawResponse).result.flatMap((group) =>
    (group.products ?? []).map((p): CartMenuItem => ({
      id: p.cartProductId,
      rowNo: ++rowNo,
      userId: 0,
      productId: p.productId,
      productName: p.productName,
      isHidden: p.isHidden,
      photoURL: p.photoURL,
      description: p.description,
      productPriceId: p.productPriceId,
      title: p.title,
      quantity: p.quantity,
      price: p.price,
      total: p.total,
      menuId: group.menuId,
      clientName: group.clientName,
      serial: group.serial,
      orderConditionId: group.orderConditionId,
      orderConditions_Ar: group.orderConditions_Ar,
      orderConditions_En: group.orderConditions_En,
      isFavorite: p.isFavorite,
      isOpen: group.isOpen,
      statusOpen: group.statusOpen,
      isDeleted: false,
      additions: p.additions ?? [],
    })),
  );
  return { result, totalCount: res?.totalCount ?? result.length, totalPrice: res?.totalPrice ?? 0 };
}

/** Normalizes the additions a cart response line carries (field names may vary). */
export function toCartAdditions(raw: unknown): CartItemAddition[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((a: { additionId?: number; id?: number; quantity?: number }) => ({
      additionId: Number(a?.additionId ?? a?.id ?? 0),
      quantity: Number(a?.quantity) || 1,
    }))
    .filter((a) => a.additionId > 0);
}

/** Same chosen additions (order ignored). */
export function sameAdditions(current: unknown, next: CartItemAddition[]): boolean {
  const key = (list: CartItemAddition[]) =>
    list
      .map((a) => a.additionId)
      .sort((x, y) => x - y)
      .join(',');
  return key(toCartAdditions(current)) === key(next);
}

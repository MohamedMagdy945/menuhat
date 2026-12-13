/**
 * Restaurant card item. The menu id comes under different keys depending on the endpoint:
 * `eMenuId` (EMHomeApp home sections, which also carry `emSponseredId` — the sponsorship row,
 * NOT the menu), `menuId` (EMHome/GetMyMenus) or `id` (other lists).
 * Always read it with `getRestaurantMenuId`.
 */
export interface Restaurant {
  id?: number;
  eMenuId?: number;
  menuId?: number;
  emSponseredId?: number;
  rowNo?: number;

  /** GetMyMenus only. */
  cityId?: number;
  governmentId?: number;
  isVisable?: boolean | null;

  clientName: string;
  clientName_En: string | null;

  government_Ar: string;
  government_En: string;

  city_Ar: string;
  city_En: string;

  address: string | null;
  address_En: string | null;

  field_Ar: string;
  field_En: string;

  visitsCount: number;

  pdfURL: string;
  logoURL: string | null;

  rate: number | null;
  isSponser: boolean | null;

  serial: string;

  fromTime: string;
  toTime: string;

  latitude: number;
  longitude: number;

  /** null when the backend has no working hours status (seen in GetMyMenus). */
  isOpen: boolean | null;
  statusOpen: number;
}

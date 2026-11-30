/** One category card (main categories tab and sub categories page of the restaurant page). */
export interface AdminCategoryTile {
  id: number;
  name: string | null;
  nameEn: string | null;
  photoUrl: string;
  order: number | null;
  /** Small line under the name (restaurant / main category). */
  subtitle: string | null;
  /** Material icon shown before the subtitle. */
  subtitleIcon: string;
  editLink: (string | number)[];
  /** Opened by the photo and name (sub categories of a main category / products of a sub category). */
  openLink: (string | number)[];
  /** Query params of `openLink`. */
  openQueryParams?: Record<string, number>;
}

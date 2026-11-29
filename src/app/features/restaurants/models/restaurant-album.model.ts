/** One album of GET /Albums/menu/{menuId}. `albumType`: 1 = profile, 2 = cover, 0 = custom. */
export interface RestaurantAlbum {
  id: number;
  menuId: number;
  name: string | null;
  thumbnail: string | null;
  imagesCount: number;
  albumType: number;
}

/** GET /Albums/{albumId}/images?Page=&PageSize= — `items` are image paths. */
export interface RestaurantAlbumImagesResponse {
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  totalCount: number;
  items: string[] | null;
}

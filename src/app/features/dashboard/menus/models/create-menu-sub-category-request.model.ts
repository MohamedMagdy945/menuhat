/**
 * POST /MenuSubCategories/{restaurantSerial} body (MenuSubCategoryDTO).
 * `photoURL.base64String` keeps its `data:…;base64,` prefix and is null when there is no photo.
 * `photoURL` itself must never be null: POST then fails with a 500 (Object reference not set…).
 */
export interface CreateMenuSubCategoryRequest {
  id: number;
  name: string;
  name_En: string;
  menuCategoryId: number;
  description: string;
  description_En: string;
  catOrder: number;
  photoURL: { base64String: string | null };
}

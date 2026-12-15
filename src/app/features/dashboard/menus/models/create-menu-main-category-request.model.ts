/**
 * POST /MenuMainCategories/{restaurantSerial} body (MenuMainCategoryDTO).
 * `photoURL.base64String` keeps its `data:…;base64,` prefix and is null when there is no photo.
 * `photoURL` itself must never be null: POST then fails with a 500 (Object reference not set…).
 */
export interface CreateMenuMainCategoryRequest {
  id: number;
  name: string;
  name_En: string;
  photoURL: { base64String: string | null };
  description: string;
  description_En: string;
}

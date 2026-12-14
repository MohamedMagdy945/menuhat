/**
 * POST /MenuMainCategories/{restaurantSerial} body (MenuMainCategoryDTO).
 * `photoURL.base64String` keeps its `data:…;base64,` prefix; null when there is no photo.
 */
export interface CreateMenuMainCategoryRequest {
  id: number;
  name: string;
  name_En: string;
  photoURL: { base64String: string } | null;
  description: string;
  description_En: string;
}

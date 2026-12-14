/**
 * POST /MenuSubCategories/{restaurantSerial} body (MenuSubCategoryDTO).
 * `photoURL.base64String` keeps its `data:…;base64,` prefix; null when there is no photo.
 */
export interface CreateMenuSubCategoryRequest {
  id: number;
  name: string;
  name_En: string;
  menuCategoryId: number;
  description: string;
  description_En: string;
  catOrder: number;
  photoURL: { base64String: string } | null;
}

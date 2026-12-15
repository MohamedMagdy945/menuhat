/**
 * PUT /MenuSubCategories/{id}?serial= body (MenuSubCategoryDTO).
 * `photoURL` is left out to keep the current photo (same rule as the main categories, where
 * `{ base64String: null }` clears it).
 */
export interface UpdateMenuSubCategoryRequest {
  id: number;
  name: string;
  name_En: string;
  menuCategoryId: number;
  description: string;
  description_En: string;
  catOrder: number;
  photoURL?: { base64String: string | null };
}

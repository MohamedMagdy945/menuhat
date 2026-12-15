/**
 * PUT /MenuMainCategories/{id} body (MenuMainCategoryDTO).
 * `photoURL` is left out to keep the current photo: `{ base64String: null }`, `""`, a bare
 * `null` or the current path all clear it (verified against the backend).
 */
export interface UpdateMenuMainCategoryRequest {
  id: number;
  name: string;
  name_En: string;
  description: string;
  description_En: string;
  catOrder: number;
  photoURL?: { base64String: string | null };
}

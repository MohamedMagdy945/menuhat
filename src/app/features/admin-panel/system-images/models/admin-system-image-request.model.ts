/** POST /Admin/AddCategoriesKeywords body (Swagger SystemImageDTO). */
export interface AdminSystemImageRequest {
  itemName_ar: string | null;
  itemName_en: string | null;
  itemCategory_ar: string | null;
  itemCategory_en: string | null;
  /** Comma separated. */
  keywords_ar: string | null;
  keyWords_en: string | null;
  /** Full data URL (`data:image/...;base64,...`). */
  photoURL: { base64String: string } | null;
}

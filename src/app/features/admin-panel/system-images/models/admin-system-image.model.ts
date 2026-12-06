/**
 * One item of GET /Admin/GetAllSystemImage. Swagger documents no response schema: fields follow
 * SystemImageDTO (+ id, photo path) and are normalized in AdminSystemImagesService.
 */
export interface AdminSystemImage {
  id: number;
  itemName_ar: string | null;
  itemName_en: string | null;
  itemCategory_ar: string | null;
  itemCategory_en: string | null;
  keywords_ar: string | null;
  keyWords_en: string | null;
  /** Resolved file URL ('' when missing). */
  photoUrl: string;
}

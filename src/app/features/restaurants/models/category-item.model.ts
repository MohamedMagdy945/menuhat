export interface CategoryItem {
  id: number;
  name: string;
  /** Category / sub-category image (e.g. "/DefaultImages/شاورما.png"); null → placeholder. */
  photoURL?: string | null;
}

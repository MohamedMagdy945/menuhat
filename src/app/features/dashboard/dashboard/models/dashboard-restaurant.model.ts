export interface DashboardRestaurant {
  id: number;
  name: string;
  location: string;
  rating: number;
  reviewsCount: number;
  isOpen: boolean;
  statusOpen?: number | null;
  isVisible: boolean;
  /** Backend spelling (ClientsMenusDTO); read when `isVisible` is missing. */
  isVisable?: boolean | null;
  profileUrl: string;
  coverUrl: string;
  pdfUrl: string;
  qrCodeUrl: string | null;
  visitsCount: number;
  backgroundColor?: string | null;
  bgColor?: string | null;
}

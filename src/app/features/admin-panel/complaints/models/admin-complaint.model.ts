/**
 * One complaint from GET /Admin/GetComplaintSupport (`items`).
 * Swagger documents no response schema: fields follow TechnicalSupportDTO (title, discription,
 * phone, email, menuId) plus the usual list fields; everything is optional and normalized in
 * AdminComplaintsService.
 */
export interface AdminComplaint {
  id: number;
  serial?: string | null;
  title?: string | null;
  discription?: string | null;
  phone?: string | null;
  email?: string | null;
  menuId?: number | null;
  clientName?: string | null;
  userId?: number | null;
  fullName?: string | null;
  complaintStatusId?: number | null;
  complaintStatusName?: string | null;
  /** insertDate / createdDate / date — whichever the backend sends. */
  insertDate?: string | null;
}

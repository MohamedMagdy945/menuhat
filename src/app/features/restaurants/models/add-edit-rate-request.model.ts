/** POST /EMRates/AddEditRate body — `id: 0` adds a new rating, an existing rating id edits it. */
export interface AddEditRateRequest {
  id: number;
  /** The restaurant's menu id (details `main.id`). */
  menuId: number;
  /** 1–5 stars. */
  rate: number;
  comment: string;
}

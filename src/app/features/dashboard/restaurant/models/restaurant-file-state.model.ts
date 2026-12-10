/** One file of the edit page: the saved URL and a replacement picked by the owner. */
export interface RestaurantFileState {
  /** Resolved URL of the saved file ('' when none). */
  current: string;
  /** Data URL of a newly picked file ('' when unchanged). */
  picked: string;
}

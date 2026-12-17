/** Strongly typed application environment configuration. */
export interface Environment {
  readonly production: boolean;
  /** REST API base URL (e.g. `http://zits.ddns.net:500/api`). */
  readonly apiUrl: string;
  /** Uploaded files / images base URL (e.g. `http://zits.ddns.net:500/UploadedFiles`). */
  readonly filesUrl: string;
  /** Reports / server origin base URL (e.g. `http://zits.ddns.net:500`). */
  readonly reportsUrl: string;
}

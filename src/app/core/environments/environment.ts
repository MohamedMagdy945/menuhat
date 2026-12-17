import { Environment } from '../models/environment.model';

/** Production environment configuration (default). */
export const environment: Environment = Object.freeze({
  production: true,
  apiUrl: 'https://api.zahran4it.com/api',
  filesUrl: 'https://api.zahran4it.com/UploadedFiles',
  reportsUrl: 'https://api.zahran4it.com',
});

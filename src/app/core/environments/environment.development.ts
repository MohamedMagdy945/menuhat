import { Environment } from '../models/environment.model';

/** Development environment configuration (swapped in via angular.json fileReplacements). */
export const environment: Environment = Object.freeze({
  production: false,
  apiUrl: 'http://zits.ddns.net:500/api',
  filesUrl: 'http://zits.ddns.net:500/UploadedFiles',
  reportsUrl: 'http://zits.ddns.net:500',
});

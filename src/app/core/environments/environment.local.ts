import { Environment } from '../models/environment.model';

/** Local LAN environment configuration (`ng serve --configuration=local` / `npm run start:local`). */
export const environment: Environment = Object.freeze({
  production: false,
  apiUrl: 'http://192.168.1.150:550/api',
  filesUrl: 'http://192.168.1.150:550/UploadedFiles',
  reportsUrl: 'http://192.168.1.150:550',
});

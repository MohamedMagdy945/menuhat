import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners
} from '@angular/core';

import { provideRouter, withViewTransitions } from '@angular/router';
import { routes } from './app.routes';

import {
  provideHttpClient,
  withInterceptors
} from '@angular/common/http';

import { authInterceptor } from './core/interceptors/auth-interceptor';
import { loadingInterceptor } from './core/interceptors/loading.interceptor';
import { UserDataService } from './core/services/userData.service';
import { onRouteViewTransition } from './core/animations/route-transition';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),

    provideAppInitializer(() => {
      inject(UserDataService).loadUserData();
    }),

    provideRouter(
      routes,
      withViewTransitions({
        skipInitialTransition: true,
        onViewTransitionCreated: onRouteViewTransition,
      }),
    ),

    provideHttpClient(
      withInterceptors([
        authInterceptor,
        loadingInterceptor
      ])
    )
  ]
};
// export const appConfig: ApplicationConfig = {
//   providers: [
//     provideRouter(routes,withViewTransitions()),
//     provideClientHydration(),

//     provideHttpClient( withFetch(), withInterceptors([ headerInterceptor, errorsInterceptor, loadingInterceptor ])),

//     provideAnimations(),

//     provideToastr(),

//     importProvidersFrom(
//       NgxSpinnerModule,
//       TranslateModule.forRoot({
//         defaultLanguage: 'en',
//         loader: provideTranslateHttpLoader({ prefix: '/assets/i18n/', suffix: '.json' })
//       })
//     )
//   ]
// };
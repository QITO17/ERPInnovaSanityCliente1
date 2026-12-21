import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { FormatoCamposService } from './core/forms/formato-campos.service';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { refreshInterceptor } from './core/interceptors/refresh.interceptor';
import { errorInterceptor } from '../core/interceptors/error.interceptor';
import { APP_OVERLAY_PROVIDER } from './core/config/overlay.config';
import { SessionSyncService } from './core/auth/session-sync.service';

export const appConfig: ApplicationConfig = {
  providers: [
    APP_OVERLAY_PROVIDER,
    provideAppInitializer(() => inject(FormatoCamposService).iniciar()),
    provideAppInitializer(() => inject(SessionSyncService).iniciar()),
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor, errorInterceptor, refreshInterceptor])),
  ],
};

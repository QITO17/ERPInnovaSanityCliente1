import {
  provideHttpClient,
  withInterceptors
} from '@angular/common/http';

import { authInterceptor } from '../interceptors/auth.interceptor';
import { refreshInterceptor } from '../interceptors/refresh.interceptor';
import { errorInterceptor } from '../interceptors/error.interceptor';

export const provideCoreHttp = () =>
  provideHttpClient(
    withInterceptors([
      authInterceptor,
      refreshInterceptor,
      errorInterceptor
    ])
  );
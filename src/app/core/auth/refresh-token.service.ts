import { Injectable, inject } from '@angular/core';

import { defer, Observable, finalize, map, shareReplay, tap } from 'rxjs';

import { AuthService } from './auth.service';
import { TokenStorageService } from './token-storage.service';

@Injectable({
  providedIn: 'root',
})
export class RefreshTokenService {
  private readonly authService = inject(AuthService);

  private readonly tokenStorage = inject(TokenStorageService);

  private enCurso?: Observable<string>;

  refresh(): Observable<string> {
    if (!this.enCurso) {
      this.enCurso = defer(() => this.authService.refreshToken()).pipe(
        tap((response) => {
          this.tokenStorage.setToken(response.data.token);

          this.tokenStorage.setRefreshToken(response.data.refreshToken);
        }),

        map((response) => response.data.token),

        finalize(() => {
          this.enCurso = undefined;
        }),
        // Comparte también los errores: ninguna petición queda esperando un token que no llegará.
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    }

    return this.enCurso;
  }
}

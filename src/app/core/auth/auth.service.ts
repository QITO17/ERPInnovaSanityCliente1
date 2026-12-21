import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpContext } from '@angular/common/http';
import { SKIP_GLOBAL_ERROR_ALERT } from '../../../core/interceptors/error.interceptor';

import { Observable, tap } from 'rxjs';

import { API_CONFIG } from '../config/api.config';
import { Router } from '@angular/router';

import { ApiResponse } from '../interfaces/api-response.interface';
import { LoginRequest } from '../interfaces/login-request.interface';
import { LoginResponse } from '../interfaces/login-response.interface';
import { RefreshRequest } from '../interfaces/refresh-request.interface';
import { RefreshResponse } from '../interfaces/refresh-response.interface';

import { TokenStorageService } from './token-storage.service';
import { SessionService } from './session.service';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly tokenStorage = inject(TokenStorageService);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  login(credentials: LoginRequest): Observable<ApiResponse<LoginResponse>> {
    return this.http
      .post<ApiResponse<LoginResponse>>(`${API_CONFIG.BASE_URL}${API_CONFIG.AUTH.LOGIN}`, {
        usuario: credentials.usuario.trim().toLowerCase(),
        password: credentials.password,
      })
      .pipe(
        tap((response) => {
          const data = response.data;

          this.tokenStorage.setToken(data.token);
          this.tokenStorage.setRefreshToken(data.refreshToken);

          this.session.setSession({
            usuario: data.usuario,
            rol: data.rol,
            permisos: data.permisos,
            menus: data.menus,
          });
        }),
      );
  }

  refreshToken(): Observable<ApiResponse<RefreshResponse>> {
    const body: RefreshRequest = {
      refreshToken: this.tokenStorage.getRefreshToken() ?? '',
    };

    return this.http
      .post<ApiResponse<RefreshResponse>>(
        `${API_CONFIG.BASE_URL}${API_CONFIG.AUTH.REFRESH}`,
        body,
        {
          context: new HttpContext().set(SKIP_GLOBAL_ERROR_ALERT, true),
        },
      )
      .pipe(
        tap((response) => {
          this.tokenStorage.setToken(response.data.token);
        }),
      );
  }

  getProfile(): Observable<ApiResponse<Omit<LoginResponse, 'token' | 'refreshToken'>>> {
    return this.http
      .get<ApiResponse<Omit<LoginResponse, 'token' | 'refreshToken'>>>(
        `${API_CONFIG.BASE_URL}${API_CONFIG.AUTH.PROFILE}`,
        {
          context: new HttpContext().set(SKIP_GLOBAL_ERROR_ALERT, true),
          headers: { 'Cache-Control': 'no-cache' },
        },
      )
      .pipe(
        tap((response) =>
          this.session.setSession({
            usuario: response.data.usuario,
            rol: response.data.rol,
            permisos: response.data.permisos,
            menus: response.data.menus,
          }),
        ),
      );
  }

  logout(): void {
    this.tokenStorage.clear();
    this.session.clear();

    this.router.navigate(['/auth/login']);
  }
}

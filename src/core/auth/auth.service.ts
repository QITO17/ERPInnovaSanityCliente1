import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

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
  providedIn: 'root'
})
export class AuthService {

  private readonly http = inject(HttpClient);
  private readonly tokenStorage = inject(TokenStorageService);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);
  
  // login(
  //   credentials: LoginRequest
  // ): Observable<ApiResponse<LoginResponse>> {

  //   return this.http
  //     .post<ApiResponse<LoginResponse>>(
  //       API_CONFIG.AUTH.LOGIN,
  //       credentials
  //     )
  //     .pipe(
  //       tap(response => {
  //         const data = response.data;

  //         this.tokenStorage.setToken(data.token);
  //         this.tokenStorage.setRefreshToken(data.refreshToken);

  //         this.session.setSession({
  //           usuario: data.usuario,
  //           rol: data.rol,
  //           permisos: data.permisos,
  //           menus: data.menus
  //         });
  //       })
  //     );
  // }

  login(credentials: LoginRequest): Observable<ApiResponse<LoginResponse>> {

  console.log('ANTES DEL HTTP');

  return this.http
    .post<ApiResponse<LoginResponse>>(
      API_CONFIG.AUTH.LOGIN,
      credentials
    )
    .pipe(
      tap(response => {

        console.log('RESPUESTA DEL LOGIN');
        console.log(response);

        const data = response.data;

        console.log('TOKEN:', data.token);
        console.log('REFRESH:', data.refreshToken);

        this.tokenStorage.setToken(data.token);

        console.log(
          'TOKEN EN STORAGE:',
          this.tokenStorage.getToken()
        );

        this.tokenStorage.setRefreshToken(data.refreshToken);

      })
    );
}

  refreshToken(): Observable<ApiResponse<RefreshResponse>> {

    const body: RefreshRequest = {
      refreshToken: this.tokenStorage.getRefreshToken() ?? ''
    };

    return this.http
      .post<ApiResponse<RefreshResponse>>(
        API_CONFIG.AUTH.REFRESH,
        body
      )
      .pipe(
        tap(response => {
          this.tokenStorage.setToken(response.data.token);
        })
      );
  }

  getProfile(): Observable<ApiResponse<LoginResponse>> {

    return this.http.get<ApiResponse<LoginResponse>>(
      API_CONFIG.AUTH.PROFILE
    );
  }

  logout(): void {
    this.tokenStorage.clear();
    this.session.clear();

    this.router.navigate(['/login']);
  }
}
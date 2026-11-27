import { Injectable, inject } from '@angular/core';

import { jwtDecode } from 'jwt-decode';

import { JwtPayload } from '../interfaces/jwt-payload.interface';

import { TokenStorageService } from './token-storage.service';

@Injectable({
  providedIn: 'root',
})
export class JwtService {
  private readonly tokenStorage = inject(TokenStorageService);

  getPayload(): JwtPayload | null {
    const token = this.tokenStorage.getToken();

    if (!token) {
      return null;
    }

    try {
      return jwtDecode<JwtPayload>(token);
    } catch {
      return null;
    }
  }

  getUserId(): string | null {
    return this.getPayload()?.id ?? null;
  }

  getEmail(): string | null {
    return this.getPayload()?.correo ?? null;
  }

  getExpiration(): Date | null {
    const exp = this.getPayload()?.exp;

    if (!exp) {
      return null;
    }

    return new Date(exp * 1000);
  }

  isExpired(): boolean {
    const exp = this.getPayload()?.exp;

    if (!exp) {
      return true;
    }

    return Date.now() >= exp * 1000;
  }

  hasValidToken(): boolean {
    return !this.isExpired();
  }

  clearInvalidSession(): void {
    this.tokenStorage.clear();
  }
}

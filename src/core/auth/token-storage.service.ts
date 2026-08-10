import { Injectable } from '@angular/core';
import { STORAGE_KEYS } from '../constants/storage.constants';

@Injectable({
  providedIn: 'root',
})
export class TokenStorageService {

  setToken(token: string): void {
    localStorage.setItem(STORAGE_KEYS.TOKEN, token);
  }


  getToken(): string | null {
    return localStorage.getItem(STORAGE_KEYS.TOKEN);
  }


  removeToken(): void {
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
  }


  setRefreshToken(token: string): void {
    localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, token);
  }

  
  getRefreshToken(): string | null {
    return localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
  }

 
  removeRefreshToken(): void {
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
  }

  hasToken(): boolean {
    return !!this.getToken();
  }

 
  hasRefreshToken(): boolean {
    return !!this.getRefreshToken();
  }

  clear(): void {
    this.removeToken();
    this.removeRefreshToken();
  }
}
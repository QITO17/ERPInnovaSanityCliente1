import { API_CONFIG } from '../../../../core/config/api.config';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Menu } from '../../../../core/models/menu.model';
import { ApiResponse } from '../../../../core/interfaces/api-response.interface';
import { CreateMenu } from '../models/menu.model';

@Injectable({
  providedIn: 'root',
})
export class MenusService {
  private readonly http = inject(HttpClient);

  private readonly url = `${API_CONFIG.BASE_URL}/menus`;

  getAll() {
    return this.http.get<ApiResponse<Menu[]>>(this.url);
  }

  create(body: CreateMenu) {
    return this.http.post<ApiResponse<Menu>>(this.url, body);
  }

  update(id: string, body: any) {
    return this.http.put<ApiResponse<Menu>>(`${this.url}/${id}`, body);
  }

  delete(id: string) {
    return this.http.delete<ApiResponse<void>>(`${this.url}/${id}`);
  }
}

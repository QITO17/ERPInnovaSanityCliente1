import { inject, Injectable } from '@angular/core';

import { HttpClient } from '@angular/common/http';

import { Observable } from 'rxjs';

import { API_CONFIG } from '../../../../../../core/config/api.config';

import { LugarArea, CreateLugarArea, UpdateLugarArea } from '../models/lugar-area.model';

@Injectable({
  providedIn: 'root',
})
export class LugarAreaService {
  private readonly http = inject(HttpClient);
  private readonly environment = API_CONFIG.BASE_URL;
  private readonly api = `${this.environment}/lugar-area`;

  getAll(): Observable<any> {
    return this.http.get(this.api);
  }

  getForReception(): Observable<any> {
    return this.http.get(`${API_CONFIG.BASE_URL}/recepciones/referencias/lugares-area`);
  }

  getById(id: string): Observable<any> {
    return this.http.get(`${this.api}/${id}`);
  }

  create(body: CreateLugarArea): Observable<any> {
    return this.http.post(this.api, body);
  }

  update(id: string, body: UpdateLugarArea): Observable<any> {
    return this.http.put(`${this.api}/${id}`, body);
  }

  delete(id: string): Observable<any> {
    return this.http.delete(`${this.api}/${id}`);
  }
}

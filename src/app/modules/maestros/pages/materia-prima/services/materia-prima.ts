import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { ApiResponse } from '../../../../../core/interfaces/api-response.interface';
import {
  MateriaPrima,
  CreateMateriaPrima,
  UpdateMateriaPrima
} from '../models/materia-prima.model';

@Injectable({
  providedIn: 'root'
})
export class MateriaPrimaService {

  private readonly http = inject(HttpClient);

  private readonly url = 'https://back-bombones-elprincipe.onrender.com/api/materias-primas';

  getAll(): Observable<ApiResponse<MateriaPrima[]>> {

    return this.http.get<ApiResponse<MateriaPrima[]>>(this.url);

  }

  getById(id: string): Observable<ApiResponse<MateriaPrima>> {

    return this.http.get<ApiResponse<MateriaPrima>>(
      `${this.url}/${id}`
    );

  }

  create(
    body: CreateMateriaPrima
  ): Observable<ApiResponse<MateriaPrima>> {

    console.log('Coy a crearlo ', body)
    return this.http.post<ApiResponse<MateriaPrima>>(
      this.url,
      body
    );

  }

  update(
    id: string,
    body: UpdateMateriaPrima
  ): Observable<ApiResponse<MateriaPrima>> {

    return this.http.put<ApiResponse<MateriaPrima>>(
      `${this.url}/${id}`,
      body
    );

  }

  delete(id: string): Observable<ApiResponse<void>> {

    return this.http.delete<ApiResponse<void>>(
      `${this.url}/${id}`
    );

  }

}
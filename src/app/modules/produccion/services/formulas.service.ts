import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_CONFIG } from '../../../core/config/api.config';
import { ApiResponse } from '../../../core/interfaces/api-response.interface';
import { CatalogosFormula, FormulaProducto, GuardarFormulaPayload } from '../models/formula.model';

@Injectable({ providedIn: 'root' })
export class FormulasService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_CONFIG.BASE_URL}/produccion/formulas`;

  catalogos(): Observable<ApiResponse<CatalogosFormula>> {
    return this.http.get<ApiResponse<CatalogosFormula>>(`${this.url}/catalogos`);
  }

  obtener(productoTerminadoId: string): Observable<ApiResponse<FormulaProducto | null>> {
    return this.http.get<ApiResponse<FormulaProducto | null>>(
      `${this.url}/producto/${productoTerminadoId}`,
    );
  }

  guardar(
    productoTerminadoId: string,
    body: GuardarFormulaPayload,
  ): Observable<ApiResponse<FormulaProducto>> {
    return this.http.put<ApiResponse<FormulaProducto>>(
      `${this.url}/producto/${productoTerminadoId}`,
      body,
    );
  }
}

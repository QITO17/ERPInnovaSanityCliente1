// import { Injectable, inject } from '@angular/core';
// import { HttpClient } from '@angular/common/http';
// import { Observable } from 'rxjs';

// import {
//   Recepcion,
//   CreateRecepcion,
//   UpdateRecepcion
// } from '../models/recepcion.model';

// import { ApiResponse } from '../../../core/interfaces/api-response.interface';

// @Injectable({
//   providedIn: 'root'
// })
// export class RecepcionService {

//   private readonly http = inject(HttpClient);

//   private readonly apiUrl =
//     'http://localhost:3000/api/recepciones';

//   getAll(): Observable<ApiResponse<Recepcion[]>> {
//     return this.http.get<ApiResponse<Recepcion[]>>(
//       this.apiUrl
//     );
//   }

//   getById(
//     id: string
//   ): Observable<ApiResponse<Recepcion>> {

//     return this.http.get<ApiResponse<Recepcion>>(
//       `${this.apiUrl}/${id}`
//     );
//   }

//   create(
//     body: CreateRecepcion
//   ): Observable<ApiResponse<Recepcion>> {

//     return this.http.post<ApiResponse<Recepcion>>(
//       this.apiUrl,
//       body
//     );
//   }


//   update(
//     id: string,
//     body: UpdateRecepcion
//   ): Observable<ApiResponse<Recepcion>> {

//     return this.http.put<ApiResponse<Recepcion>>(
//       `${this.apiUrl}/${id}`,
//       body
//     );
//   }

//   delete(
//     id: string
//   ): Observable<ApiResponse<null>> {

//     return this.http.delete<ApiResponse<null>>(
//       `${this.apiUrl}/${id}`
//     );
//   }
// }

import { Injectable, inject } from '@angular/core';
import {
  HttpClient,
  HttpParams,
} from '@angular/common/http';
import { Observable } from 'rxjs';

import {
  Recepcion,
  CreateRecepcion,
  UpdateRecepcion,
} from '../models/recepcion.model';

import {
  Proveedor,
  Bodega,
  LugarArea,
  CategoriaProducto,
  UnidadMedida,
  Producto,
} from '../models/recepcion.model';

import { ApiResponse } from '../../../core/interfaces/api-response.interface';

@Injectable({
  providedIn: 'root',
})
export class RecepcionService {

  // ============================================================
  // DEPENDENCIAS
  // ============================================================

  private readonly http = inject(HttpClient);

  // ============================================================
  // URLS
  // ============================================================

  private readonly apiUrl =
    'http://localhost:3000/api/recepciones';

  private readonly proveedoresUrl =
    'http://localhost:3000/api/proveedores';

  private readonly bodegasUrl =
    'http://localhost:3000/api/bodegas';

  private readonly lugaresAreasUrl =
    'http://localhost:3000/api/lugar-area';

  private readonly productosUrl =
    'http://localhost:3000/api/productos';

  private readonly categoriasUrl =
    'http://localhost:3000/api/categorias-productos';

  private readonly unidadesMedidaUrl =
    'http://localhost:3000/api/unidad-medida';


  // ============================================================
  // RECEPCIONES
  // ============================================================

  getAll(): Observable<ApiResponse<Recepcion[]>> {
    return this.http.get<ApiResponse<Recepcion[]>>(
      this.apiUrl
    );
  }

  getById(
    id: string
  ): Observable<ApiResponse<Recepcion>> {
    return this.http.get<ApiResponse<Recepcion>>(
      `${this.apiUrl}/${id}`
    );
  }

  create(
    body: CreateRecepcion
  ): Observable<ApiResponse<Recepcion>> {
    return this.http.post<ApiResponse<Recepcion>>(
      this.apiUrl,
      body
    );
  }

  update(
    id: string,
    body: UpdateRecepcion
  ): Observable<ApiResponse<Recepcion>> {
    return this.http.put<ApiResponse<Recepcion>>(
      `${this.apiUrl}/${id}`,
      body
    );
  }

  delete(
    id: string
  ): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(
      `${this.apiUrl}/${id}`
    );
  }


  // ============================================================
  // PROVEEDORES
  // ============================================================

  getProveedores(
    search: string = ''
  ): Observable<ApiResponse<Proveedor[]>> {

    const params = new HttpParams()
      .set('search', search.trim());

      console.log('panda')
    return this.http.get<ApiResponse<Proveedor[]>>(
      this.proveedoresUrl,
      { params }
    ); 
  }


  // ============================================================
  // BODEGAS
  // ============================================================

  getBodegas(
    search: string = ''
  ): Observable<ApiResponse<Bodega[]>> {

    const params = new HttpParams()
      .set('search', search.trim());

    return this.http.get<ApiResponse<Bodega[]>>(
      this.bodegasUrl,
      { params }
    );
  }


  // ============================================================
  // LUGARES / ÁREAS
  // ============================================================

  getLugaresAreas(
    search: string = ''
  ): Observable<ApiResponse<LugarArea[]>> {

    const params = new HttpParams()
      .set('search', search.trim());

    return this.http.get<ApiResponse<LugarArea[]>>(
      this.lugaresAreasUrl,
      { params }
    );
  }


  // ============================================================
  // PRODUCTOS
  // ============================================================

  getProductos(
    search: string = ''
  ): Observable<ApiResponse<Producto[]>> {

    const params = new HttpParams()
      .set('search', search.trim());

    return this.http.get<ApiResponse<Producto[]>>(
      this.productosUrl,
      { params }
    );
  }


  // ============================================================
  // CATEGORÍAS DE PRODUCTOS
  // ============================================================

  getCategoriasProductos(
    search: string = ''
  ): Observable<ApiResponse<CategoriaProducto[]>> {

    const params = new HttpParams()
      .set('search', search.trim());

    return this.http.get<ApiResponse<CategoriaProducto[]>>(
      this.categoriasUrl,
      { params }
    );
  }


  // ============================================================
  // UNIDADES DE MEDIDA
  // ============================================================

  getUnidadesMedida(
    search: string = ''
  ): Observable<ApiResponse<UnidadMedida[]>> {

    const params = new HttpParams()
      .set('search', search.trim());

    return this.http.get<ApiResponse<UnidadMedida[]>>(
      this.unidadesMedidaUrl,
      { params }
    );
  }
}
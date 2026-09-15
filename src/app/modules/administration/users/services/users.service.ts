import { API_CONFIG } from '../../../../core/config/api.config';
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import { Observable } from 'rxjs';

import { ApiResponse } from '../../../../core/interfaces/api-response.interface';

import { User, CreateUser, UpdateUser } from '../models/user.model';

@Injectable({
  providedIn: 'root'
})
export class UsersService {

  private readonly http = inject(HttpClient);

  private readonly API = `${API_CONFIG.BASE_URL}/usuarios`;

  getAll():Observable<ApiResponse<User[]>>{

      return this.http.get<ApiResponse<User[]>>(this.API);

  }

  getById(id:string):Observable<ApiResponse<User>>{

      return this.http.get<ApiResponse<User>>(`${this.API}/${id}`);

  }

  create(body:CreateUser){
      return this.http.post<ApiResponse<User>>(this.API,body);

  }

  update(id:string,body:UpdateUser){

      return this.http.put<ApiResponse<User>>(`${this.API}/${id}`,body);

  }

  delete(id:string){

      return this.http.delete<ApiResponse<void>>(`${this.API}/${id}`);

  }

}
import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { HANDLES_NOT_FOUND } from '../error.interceptor';
import { Procedure, ProcedureRequest } from '../models';

// Formato que usa la pantalla features/procedures/procedure-list.ts.
export interface ProcedureDto {
  id: number;
  name: string;
  date: string;
  notes?: string | null;
  petId: number;
}

export interface CreateProcedureRequest {
  name: string;
  date?: string | null;
  notes?: string | null;
}

/** US-307: procedimientos veterinarios de una mascota. */
@Injectable({ providedIn: 'root' })
export class ProcedureService {
  private readonly http = inject(HttpClient);

  getByPet(petId: number): Observable<Procedure[]> {
    return this.http.get<Procedure[]>(this.url(petId), {
      context: new HttpContext().set(HANDLES_NOT_FOUND, true),
    });
  }

  create(petId: number, request: ProcedureRequest | CreateProcedureRequest): Observable<Procedure> {
    return this.http.post<Procedure>(this.url(petId), request);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${environment.apiUrl}/procedures/${id}`);
  }

  private url(petId: number): string {
    return `${environment.apiUrl}/pets/${petId}/procedures`;
  }
}

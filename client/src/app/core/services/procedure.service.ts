import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { HANDLES_NOT_FOUND } from '../error.interceptor';
import { Procedure, ProcedureRequest } from '../models';

/** US-307: procedimientos veterinarios de una mascota. */
@Injectable({ providedIn: 'root' })
export class ProcedureService {
  private readonly http = inject(HttpClient);

  getByPet(petId: number): Observable<Procedure[]> {
    return this.http.get<Procedure[]>(this.url(petId), {
      context: new HttpContext().set(HANDLES_NOT_FOUND, true),
    });
  }

  create(petId: number, request: ProcedureRequest): Observable<Procedure> {
    return this.http.post<Procedure>(this.url(petId), request);
  }

  private url(petId: number): string {
    return `${environment.apiUrl}/pets/${petId}/procedures`;
  }
}

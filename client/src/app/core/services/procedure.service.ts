import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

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

@Injectable({ providedIn: 'root' })
export class ProcedureService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  getByPet(petId: number): Observable<ProcedureDto[]> {
    return this.http.get<ProcedureDto[]>(`${this.apiUrl}/pets/${petId}/procedures`);
  }

  create(petId: number, payload: CreateProcedureRequest): Observable<ProcedureDto> {
    return this.http.post<ProcedureDto>(`${this.apiUrl}/pets/${petId}/procedures`, payload);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/procedures/${id}`);
  }
}

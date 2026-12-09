import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { Treatment, TreatmentRequest } from '../models';

/** US-305. Los tratamientos se consultan y registran por paciente. */
@Injectable({ providedIn: 'root' })
export class TreatmentService {
  private readonly http = inject(HttpClient);

  getByPet(petId: number): Observable<Treatment[]> {
    return this.http.get<Treatment[]>(this.url(petId));
  }

  create(petId: number, request: TreatmentRequest): Observable<Treatment> {
    return this.http.post<Treatment>(this.url(petId), request);
  }

  private url(petId: number): string {
    return `${environment.apiUrl}/pets/${petId}/treatments`;
  }
}

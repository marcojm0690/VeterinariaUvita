import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { HANDLES_NOT_FOUND } from '../error.interceptor';
import { ClinicalEvolution, ClinicalEvolutionRequest } from '../models';

@Injectable({ providedIn: 'root' })
export class ClinicalEvolutionService {
  private readonly http = inject(HttpClient);

  getByPet(petId: number): Observable<ClinicalEvolution[]> {
    return this.http.get<ClinicalEvolution[]>(this.url(petId), {
      context: new HttpContext().set(HANDLES_NOT_FOUND, true),
    });
  }

  create(petId: number, request: ClinicalEvolutionRequest): Observable<ClinicalEvolution> {
    return this.http.post<ClinicalEvolution>(this.url(petId), request);
  }

  private url(petId: number): string {
    return `${environment.apiUrl}/pets/${petId}/evolutions`;
  }
}

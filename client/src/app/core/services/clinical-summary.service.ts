import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import { HANDLES_NOT_FOUND } from '../error.interceptor';
import { ClinicalSummary } from '../models';

@Injectable({ providedIn: 'root' })
export class ClinicalSummaryService {
  private readonly http = inject(HttpClient);

  getByPet(petId: number): Observable<ClinicalSummary> {
    return this.http.get<ClinicalSummary>(`${environment.apiUrl}/pets/${petId}/clinical-summary`, {
      context: new HttpContext().set(HANDLES_NOT_FOUND, true),
    });
  }
}

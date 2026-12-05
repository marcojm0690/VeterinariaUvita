

import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class VaccinationService {
private readonly http = inject(HttpClient);

getByPetId(petId: number): Observable<unknown[]> {
    return this.http.get<unknown[]>(
    `${environment.apiUrl}/pets/${petId}/vaccinations`
    );
}
}


import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

export interface VacunaApi {
    id: number;
    vaccineName: string;
    applicationDate: string;
    notes: string | null;
}

@Injectable({ providedIn: 'root' })
export class VaccinationService {
private readonly http = inject(HttpClient);

    getByPetId(petId: number): Observable<VacunaApi[]> {
    return this.http.get<VacunaApi[]>(
    `${environment.apiUrl}/pets/${petId}/vaccinations`
    );
}
}


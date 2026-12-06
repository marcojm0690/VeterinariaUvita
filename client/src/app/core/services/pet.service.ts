import { Injectable } from '@angular/core';

import { Pet, PetRequest } from '../models';
import { CrudService } from './crud.service';

@Injectable({ providedIn: 'root' })
export class PetService extends CrudService<Pet, PetRequest> {
  protected readonly resource = 'pets';

  registerVaccination(
    petId: number,
    request: { name: string; date: string; notes?: string },
  ) {
    return this.http.post<unknown>(`${this.url}/${petId}/vaccinations`, {
      vaccineName: request.name,
      applicationDate: request.date,
      notes: request.notes,
    });
  }
}

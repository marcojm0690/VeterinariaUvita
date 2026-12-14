import { Injectable } from '@angular/core';

import { Pet, PetRequest, VitalSign } from '../models';
import { CrudService } from './crud.service';
import { environment } from '../../../environments/environment';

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

  registerVitalSigns(
    petId: number,
    request: {
      date?: string;
      weightKg: number;
      temperatureC: number;
      heartRate: number;
      respiratoryRate: number;
      notes?: string;
      medicalRecordId?: number;
    },
  ) {
    return this.http.post<VitalSign>(
      `${this.url}/${petId}/vital-signs`,
      request,
    );
  }

  updateWeight(pet: Pet, weightKg: number) {
    return this.update(pet.id, {
      name: pet.name,
      species: pet.species,
      breed: pet.breed ?? null,
      birthDate: pet.birthDate ?? null,
      weightKg,
      ownerId: pet.ownerId,
    });
  }

  getVitalSigns(petId: number) {
    return this.http.get<VitalSign[]>(
      `${this.url}/${petId}/vital-signs`
    );
  }
  updateVitalSign(
    id: number,
    request: {
      date?: string;
      weightKg: number;
      temperatureC: number;
      heartRate: number;
      respiratoryRate: number;
      notes?: string;
    },
  ) {
    return this.http.put<VitalSign>(
      `${environment.apiUrl}/vital-signs/${id}`,
      request,
    );
  }

  deleteVitalSign(id: number) {
    return this.http.delete<void>(
      `${environment.apiUrl}/vital-signs/${id}`,
    );
  }
}

import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface PetAllergyDto {
  id: number;
  description: string;
  severity?: string | null;
  notes?: string | null;
  recordedDate: string;
  petId: number;
}

export interface CreatePetAllergyRequest {
  description: string;
  severity?: string | null;
  notes?: string | null;
  recordedDate?: string | null;
}

export interface MedicalHistoryDto {
  id: number;
  category: string;
  description: string;
  eventDate?: string | null;
  notes?: string | null;
  petId: number;
}

export interface CreateMedicalHistoryRequest {
  category: string;
  description: string;
  eventDate?: string | null;
  notes?: string | null;
}

@Injectable({ providedIn: 'root' })
export class AllergiesHistoryService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  getAllergies(petId: number): Observable<PetAllergyDto[]> {
    return this.http.get<PetAllergyDto[]>(`${this.apiUrl}/pets/${petId}/allergies`);
  }

  createAllergy(petId: number, payload: CreatePetAllergyRequest): Observable<PetAllergyDto> {
    return this.http.post<PetAllergyDto>(`${this.apiUrl}/pets/${petId}/allergies`, payload);
  }

  deleteAllergy(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/allergies/${id}`);
  }

  getMedicalHistories(petId: number): Observable<MedicalHistoryDto[]> {
    return this.http.get<MedicalHistoryDto[]>(`${this.apiUrl}/pets/${petId}/medical-histories`);
  }

  createMedicalHistory(petId: number, payload: CreateMedicalHistoryRequest): Observable<MedicalHistoryDto> {
    return this.http.post<MedicalHistoryDto>(`${this.apiUrl}/pets/${petId}/medical-histories`, payload);
  }

  deleteMedicalHistory(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/medical-histories/${id}`);
  }
}

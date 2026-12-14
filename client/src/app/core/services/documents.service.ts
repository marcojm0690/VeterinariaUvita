
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type DocumentType = 'Exam' | 'XRay' | 'Prescription' | 'Other';

export interface DocumentDto {
  id: number;
  type: DocumentType;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  uploadedAt: string;
  petId: number;
}

@Injectable({ providedIn: 'root' })
export class DocumentsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  getDocuments(petId: number): Observable<DocumentDto[]> {
    return this.http.get<DocumentDto[]>(
      `${this.apiUrl}/pets/${petId}/documents`
    );
  }

  uploadDocument(
    petId: number,
    file: File,
    type: DocumentType
  ): Observable<DocumentDto> {
    const formData = new FormData();
    formData.append('File', file);
    formData.append('Type', type);

    return this.http.post<DocumentDto>(
      `${this.apiUrl}/pets/${petId}/documents`,
      formData
    );
  }

  downloadDocument(id: number): Observable<Blob> {
    return this.http.get(
      `${this.apiUrl}/documents/${id}/content`,
      { responseType: 'blob' }
    );
  }
}

import { Component, Input, OnChanges, SimpleChanges, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { finalize } from 'rxjs';

export interface MedicalRecordDto {
  id: number;
  date: string;
  diagnosis: string;
  treatment?: string | null;
  notes?: string | null;
  petId: number;
}

@Component({
  selector: 'app-tratamientos-medicamentos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './tratamientos-medicamentos.component.html',
  styleUrl: './tratamientos-medicamentos.component.scss'
})
export class TratamientosMedicamentosComponent implements OnChanges {
  private readonly http = inject(HttpClient);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly baseUrl = 'http://localhost:5231/api/medical-records';

  @Input({ required: true }) petId!: number;

  records: MedicalRecordDto[] = [];
  loading = false;
  saving = false;
  errorMessage = '';

  editingId: number | null = null;
  updating = false;
  editForm = {
    date: '',
    diagnosis: '',
    treatment: '',
    notes: ''
  };

  form = {
    petId: 0,
    date: new Date().toISOString().split('T')[0],
    diagnosis: '',
    treatment: '',
    notes: ''
  };

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['petId'] && this.petId) {
      this.form.petId = Number(this.petId);
      this.errorMessage = '';
      this.editingId = null;
      this.records = this.readFromStorage(Number(this.petId));
      this.cdr.detectChanges();
    }
  }

  private storageKey(petId: number): string {
    return `veterinaria_uvita_medical_records_pet_${petId}`;
  }

  private readFromStorage(petId: number): MedicalRecordDto[] {
    try {
      const raw = localStorage.getItem(this.storageKey(petId));
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private saveToStorage(petId: number, items: MedicalRecordDto[]): void {
    try {
      localStorage.setItem(this.storageKey(petId), JSON.stringify(items));
    } catch {
      // Ignorar errores de cuota o almacenamiento
    }
  }

  private setError(msg: string): void {
    Promise.resolve().then(() => {
      this.errorMessage = msg;
      this.cdr.detectChanges();
    });
  }

  private toDateInputValue(dateStr?: string | null): string {
    if (!dateStr) return new Date().toISOString().split('T')[0];
    return String(dateStr).slice(0, 10);
  }

  createTreatment(): void {
    const currentPetId = Number(this.petId);
    if (!currentPetId || !this.form.diagnosis.trim()) {
      this.setError('El diagnóstico / motivo es obligatorio.');
      return;
    }

    this.saving = true;
    this.errorMessage = '';
    this.cdr.detectChanges();

    const payload = {
      petId: currentPetId,
      date: this.form.date ? new Date(`${this.form.date}T12:00:00`).toISOString() : new Date().toISOString(),
      diagnosis: this.form.diagnosis.trim(),
      treatment: this.form.treatment?.trim() || null,
      notes: this.form.notes?.trim() || null
    };

    this.http
      .post<MedicalRecordDto>(this.baseUrl, payload)
      .pipe(
        finalize(() => {
          this.saving = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (created) => {
          this.records = [created, ...this.records];
          this.saveToStorage(currentPetId, this.records);
          this.form = {
            petId: currentPetId,
            date: new Date().toISOString().split('T')[0],
            diagnosis: '',
            treatment: '',
            notes: ''
          };
          this.cdr.detectChanges();
        },
        error: () => {
          this.setError('No se pudo guardar el tratamiento.');
        }
      });
  }

  startEdit(item: MedicalRecordDto): void {
    this.errorMessage = '';
    this.editingId = item.id;
    this.editForm = {
      date: this.toDateInputValue(item.date),
      diagnosis: item.diagnosis || '',
      treatment: item.treatment || '',
      notes: item.notes || ''
    };
    this.cdr.detectChanges();
  }

  cancelEdit(): void {
    this.editingId = null;
    this.errorMessage = '';
    this.cdr.detectChanges();
  }

  updateRecord(id: number): void {
    const currentPetId = Number(this.petId);
    if (!currentPetId || !this.editForm.diagnosis.trim()) {
      this.setError('El diagnóstico / motivo es obligatorio.');
      return;
    }

    this.updating = true;
    this.errorMessage = '';
    this.cdr.detectChanges();

    const isoDate = this.editForm.date
      ? new Date(`${this.editForm.date}T12:00:00`).toISOString()
      : new Date().toISOString();

    const payload = {
      petId: currentPetId,
      date: isoDate,
      diagnosis: this.editForm.diagnosis.trim(),
      treatment: this.editForm.treatment?.trim() || null,
      notes: this.editForm.notes?.trim() || null
    };

    this.http
      .put<void>(`${this.baseUrl}/${id}`, payload)
      .pipe(
        finalize(() => {
          this.updating = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: () => {
          this.records = this.records.map((r) =>
            r.id === id
              ? {
                  ...r,
                  petId: currentPetId,
                  date: isoDate,
                  diagnosis: payload.diagnosis,
                  treatment: payload.treatment,
                  notes: payload.notes
                }
              : r
          );
          this.saveToStorage(currentPetId, this.records);
          this.editingId = null;
          this.cdr.detectChanges();
        },
        error: () => {
          this.setError('No se pudo actualizar el tratamiento.');
        }
      });
  }

  deleteRecord(id: number): void {
    const currentPetId = Number(this.petId);
    this.errorMessage = '';
    this.http.delete(`${this.baseUrl}/${id}`).subscribe({
      next: () => {
        this.records = this.records.filter((r) => r.id !== id);
        if (this.editingId === id) {
          this.editingId = null;
        }
        if (currentPetId) {
          this.saveToStorage(currentPetId, this.records);
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.setError('No se pudo eliminar el registro.');
      }
    });
  }
}

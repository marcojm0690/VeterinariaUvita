import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormGroupDirective } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { catchError, forkJoin, of } from 'rxjs';

import { formatDate, toIsoDate } from '../../core/dates';
import { Pet } from '../../core/models';
import {
  AllergiesHistoryService,
  MedicalHistoryDto,
  PetAllergyDto,
} from '../../core/services/allergies-history.service';
import { PetService } from '../../core/services/pet.service';

const NOT_BLANK = Validators.pattern(/[^\s]/);

/** US-309: registro y consulta de alergias y antecedentes por paciente. */
@Component({
  selector: 'app-pet-allergies-history',
  imports: [ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  template: `
    <section class="panel" aria-labelledby="allergies-history-title">
      <h2 id="allergies-history-title" class="sr-only">Alergias y Antecedentes Médicos</h2>

      @if (notice()) {
        <p class="notice">{{ notice() }}</p>
      }

      <div class="grid-two">
        <section class="column-card">
          <div class="column-header">
            <div>
              <h3>Alergias</h3>
              <span class="section-hint">Registro de alergia o reacción</span>
            </div>
            <span class="count">{{ allergies().length }}</span>
          </div>

          <form class="fields" [formGroup]="allergyForm" #allergyDir="ngForm" (ngSubmit)="saveAllergy(allergyDir)">
            <mat-form-field appearance="outline">
              <mat-label>Alergia o reacción</mat-label>
              <input matInput formControlName="description" maxlength="200" placeholder="Ej. Sarpullido, picazón..." required />
              <mat-error>Indique la alergia.</mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Severidad (opcional)</mat-label>
              <input matInput formControlName="severity" maxlength="50" placeholder="Leve, Moderada, Grave" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Fecha de registro</mat-label>
              <input matInput type="date" formControlName="recordedDate" required />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Notas de la alergia (opcional)</mat-label>
              <textarea matInput rows="2" formControlName="notes" maxlength="1000"></textarea>
            </mat-form-field>

            <button mat-flat-button class="submit-btn" type="submit" [disabled]="savingAllergy()">
              Guardar alergia
            </button>
          </form>

          <ul class="record-list">
            @for (a of allergies(); track a.id) {
              <li class="record-card card-allergy">
                @if (editingAllergyId() === a.id) {
                  <div class="edit-box" [formGroup]="editAllergyForm">
                    <mat-form-field appearance="outline">
                      <mat-label>Alergia o reacción</mat-label>
                      <input matInput formControlName="description" maxlength="200" required />
                      <mat-error>Indique la alergia.</mat-error>
                    </mat-form-field>

                    <mat-form-field appearance="outline">
                      <mat-label>Severidad (opcional)</mat-label>
                      <input matInput formControlName="severity" maxlength="50" />
                    </mat-form-field>

                    <mat-form-field appearance="outline">
                      <mat-label>Fecha de registro</mat-label>
                      <input matInput type="date" formControlName="recordedDate" required />
                    </mat-form-field>

                    <mat-form-field appearance="outline">
                      <mat-label>Notas de la alergia (opcional)</mat-label>
                      <textarea matInput rows="2" formControlName="notes" maxlength="1000"></textarea>
                    </mat-form-field>

                    <div class="edit-actions">
                      <button mat-flat-button type="button" (click)="saveAllergyEdit(a.id)">Guardar</button>
                      <button mat-stroked-button type="button" (click)="cancelAllergyEdit()">Cancelar</button>
                    </div>
                  </div>
                } @else {
                  <div class="record-top">
                    <div>
                      @if (selectedPet(); as pet) {
                        <div class="card-pet-meta">
                          <span><strong>Mascota:</strong> {{ pet.name }} ({{ pet.species }})</span>
                          <span>·</span>
                          <span><strong>Dueño:</strong> {{ pet.ownerName || 'Sin registrar' }}</span>
                        </div>
                      }
                      <strong class="record-title">Alergias</strong>
                      <div class="record-subline">
                        <span class="pill pill-allergy">Alergia: {{ a.description }}</span>
                      </div>
                      @if (a.severity) {
                        <div class="record-subline">
                          <span class="badge">Severidad: {{ a.severity }}</span>
                        </div>
                      }
                    </div>
                    <div class="card-actions">
                      <button
                        mat-stroked-button
                        class="edit-btn"
                        type="button"
                        (click)="startAllergyEdit(a)"
                      >
                        Editar
                      </button>
                      <button
                        mat-stroked-button
                        class="delete-btn"
                        type="button"
                        (click)="removeAllergy(a.id)"
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>

                  <div class="record-dates">
                    <span class="date-badge date-history">Fecha de registro: {{ format(a.recordedDate) }}</span>
                  </div>

                  @if (a.notes) {
                    <div class="sub-box">
                      <span class="sub-label">Notas</span>
                      <p class="sub-text">{{ a.notes }}</p>
                    </div>
                  }
                }
              </li>
            } @empty {
              <li class="empty-card">Sin alergias registradas.</li>
            }
          </ul>
        </section>

        <section class="column-card">
          <div class="column-header">
            <div>
              <h3>Antecedentes Médicos</h3>
              <span class="section-hint">Registro de Antecedentes Médicos</span>
            </div>
            <span class="count">{{ histories().length }}</span>
          </div>

          <form class="fields" [formGroup]="historyForm" #historyDir="ngForm" (ngSubmit)="saveHistory(historyDir)">
            <mat-form-field appearance="outline">
              <mat-label>Categoría del Antecedente</mat-label>
              <input matInput formControlName="category" maxlength="100" placeholder="Cirugía, Enfermedad crónica..." required />
              <mat-error>Indique la categoría.</mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Fecha del evento (opcional)</mat-label>
              <input matInput type="date" formControlName="eventDate" />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Descripción del antecedente</mat-label>
              <textarea matInput rows="2" formControlName="description" maxlength="1000" required></textarea>
              <mat-error>Describa el antecedente.</mat-error>
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Notas del antecedente (opcional)</mat-label>
              <textarea matInput rows="2" formControlName="notes" maxlength="1000"></textarea>
            </mat-form-field>

            <button mat-flat-button class="submit-btn" type="submit" [disabled]="savingHistory()">
              Guardar antecedente
            </button>
          </form>

          <ul class="record-list">
            @for (h of histories(); track h.id) {
              <li class="record-card card-history">
                @if (editingHistoryId() === h.id) {
                  <div class="edit-box" [formGroup]="editHistoryForm">
                    <mat-form-field appearance="outline">
                      <mat-label>Categoría del Antecedente</mat-label>
                      <input matInput formControlName="category" maxlength="100" required />
                      <mat-error>Indique la categoría.</mat-error>
                    </mat-form-field>

                    <mat-form-field appearance="outline">
                      <mat-label>Fecha del evento (opcional)</mat-label>
                      <input matInput type="date" formControlName="eventDate" />
                    </mat-form-field>

                    <mat-form-field appearance="outline">
                      <mat-label>Descripción del antecedente</mat-label>
                      <textarea matInput rows="2" formControlName="description" maxlength="1000" required></textarea>
                      <mat-error>Describa el antecedente.</mat-error>
                    </mat-form-field>

                    <mat-form-field appearance="outline">
                      <mat-label>Notas del antecedente (opcional)</mat-label>
                      <textarea matInput rows="2" formControlName="notes" maxlength="1000"></textarea>
                    </mat-form-field>

                    <div class="edit-actions">
                      <button mat-flat-button type="button" (click)="saveHistoryEdit(h.id)">Guardar</button>
                      <button mat-stroked-button type="button" (click)="cancelHistoryEdit()">Cancelar</button>
                    </div>
                  </div>
                } @else {
                  <div class="record-top">
                    <div>
                      @if (selectedPet(); as pet) {
                        <div class="card-pet-meta">
                          <span><strong>Mascota:</strong> {{ pet.name }} ({{ pet.species }})</span>
                          <span>·</span>
                          <span><strong>Dueño:</strong> {{ pet.ownerName || 'Sin registrar' }}</span>
                        </div>
                      }
                      <strong class="record-title">Antecedentes Médicos</strong>
                      <div class="record-subline">
                        <span class="pill pill-history">Categoría del Antecedente: {{ h.category }}</span>
                      </div>
                    </div>
                    <div class="card-actions">
                      <button
                        mat-stroked-button
                        class="edit-btn"
                        type="button"
                        (click)="startHistoryEdit(h)"
                      >
                        Editar
                      </button>
                      <button
                        mat-stroked-button
                        class="delete-btn"
                        type="button"
                        (click)="removeHistory(h.id)"
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>

                  @if (h.eventDate) {
                    <div class="record-dates">
                      <span class="date-badge date-allergy">Fecha del evento: {{ format(h.eventDate) }}</span>
                    </div>
                  }

                  <div class="sub-box">
                    <span class="sub-label">Descripción</span>
                    <p class="sub-text">{{ h.description }}</p>
                  </div>

                  @if (h.notes) {
                    <div class="sub-box">
                      <span class="sub-label">Notas</span>
                      <p class="sub-text">{{ h.notes }}</p>
                    </div>
                  }
                }
              </li>
            } @empty {
              <li class="empty-card">Sin antecedentes registrados.</li>
            }
          </ul>
        </section>
      </div>
    </section>
  `,
  styles: `
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
      white-space: nowrap;
    }

    .notice {
      margin: 0 0 14px;
      padding: 8px 12px;
      border-radius: 8px;
      background: #fef9c3;
      border: 1px solid #fde047;
      color: #854d0e;
      font-size: 0.84rem;
    }

    .grid-two {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(340px, 1fr));
      gap: 24px;
      align-items: start;
    }

    .column-card {
      background: #ffffff;
      border: 1px solid var(--vet-line, #e2e8f0);
      border-radius: 14px;
      padding: 20px;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
    }

    .column-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 16px;
      padding-bottom: 10px;
      border-bottom: 1px solid var(--vet-line, #e2e8f0);
    }

    .column-header h3 {
      margin: 0;
      font-size: 1.08rem;
      font-weight: 700;
      color: var(--vet-sea-ink, #0f172a);
    }

    .section-hint {
      display: block;
      margin-top: 2px;
      font-size: 0.78rem;
      color: #64748b;
    }

    .count {
      font-size: 0.8rem;
      font-weight: 600;
      padding: 2px 9px;
      border-radius: 999px;
      background: rgba(15, 118, 110, 0.1);
      color: var(--vet-sea, #0f766e);
    }

    .fields {
      display: grid;
      gap: 10px;
    }

    .submit-btn {
      margin-top: 4px;
      width: 100%;
      border-radius: 8px;
      font-weight: 600;
    }

    .record-list {
      margin: 20px 0 0;
      padding: 0;
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .record-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-left-width: 4px;
      border-left-style: solid;
      border-radius: 10px;
      padding: 14px 16px;
      transition: border-color 0.15s ease, background-color 0.15s ease;
    }

    .record-card:hover {
      background: #f1f5f9;
    }

    .card-allergy {
      border-left-color: #7c3aed;
    }

    .card-history {
      border-left-color: #16a34a;
    }

    .record-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
    }

    .card-pet-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      font-size: 0.78rem;
      color: #475569;
      margin-bottom: 4px;
    }

    .record-title {
      display: block;
      font-size: 1rem;
      font-weight: 700;
      color: #0f172a;
    }

    .record-subline {
      margin-top: 7px;
      display: flex;
      align-items: center;
    }

    .pill {
      display: inline-block;
      font-size: 0.8rem;
      font-weight: 600;
      padding: 3px 10px;
      border-radius: 999px;
    }

    .pill-allergy {
      background: #ede9fe;
      color: #5b21b6;
    }

    .pill-history {
      background: #dcfce7;
      color: #166534;
    }

    .badge {
      display: inline-block;
      font-size: 0.76rem;
      font-weight: 600;
      padding: 2px 9px;
      border-radius: 999px;
      background: #e0f2fe;
      color: #0369a1;
    }

    .record-dates {
      margin-top: 8px;
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .date-badge {
      display: inline-block;
      font-size: 0.76rem;
      font-weight: 600;
      padding: 2px 9px;
      border-radius: 999px;
    }

    .date-allergy {
      background: #fef3c7;
      color: #92400e;
    }

    .date-history {
      background: #fae8ff;
      color: #86198f;
    }

    .sub-box {
      margin-top: 10px;
      padding: 8px 10px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
    }

    .sub-label {
      display: block;
      font-size: 0.72rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #64748b;
      margin-bottom: 3px;
    }

    .sub-text {
      margin: 0;
      font-size: 0.9rem;
      color: #1e293b;
      white-space: pre-line;
      overflow-wrap: anywhere;
    }

    .card-actions,
    .edit-actions {
      display: flex;
      gap: 8px;
      flex-shrink: 0;
      flex-wrap: wrap;
    }

    .edit-btn {
      flex-shrink: 0;
      font-size: 0.78rem;
      min-height: 30px;
    }

    .delete-btn {
      flex-shrink: 0;
      font-size: 0.78rem;
      min-height: 30px;
      border-color: #fecaca !important;
      color: #b91c1c !important;
    }

    .delete-btn:hover {
      background: #fef2f2 !important;
    }

    .edit-box {
      display: grid;
      gap: 10px;
    }

    .empty-card {
      text-align: center;
      padding: 18px;
      border: 1px dashed #cbd5e1;
      border-radius: 10px;
      color: #64748b;
      font-size: 0.9rem;
    }
  `,
})
export class PetAllergiesHistory {
  private readonly service = inject(AllergiesHistoryService);
  private readonly petService = inject(PetService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly snackBar = inject(MatSnackBar);

  readonly petId = input.required<number>();

  protected readonly pets = signal<Pet[]>([]);
  protected readonly selectedPet = computed(
    () => this.pets().find((p) => p.id === this.petId()) ?? null,
  );
  protected readonly notice = signal('');
  protected readonly savingAllergy = signal(false);
  protected readonly savingHistory = signal(false);
  protected readonly editingAllergyId = signal<number | null>(null);
  protected readonly editingHistoryId = signal<number | null>(null);
  protected readonly allergies = signal<PetAllergyDto[]>([]);
  protected readonly histories = signal<MedicalHistoryDto[]>([]);
  protected readonly format = formatDate;

  protected readonly allergyForm = this.fb.group({
    description: ['', [Validators.required, NOT_BLANK]],
    severity: [''],
    recordedDate: [toIsoDate(new Date()), [Validators.required]],
    notes: [''],
  });

  protected readonly historyForm = this.fb.group({
    category: ['', [Validators.required, NOT_BLANK]],
    eventDate: [''],
    description: ['', [Validators.required, NOT_BLANK]],
    notes: [''],
  });

  protected readonly editAllergyForm = this.fb.group({
    description: ['', [Validators.required, NOT_BLANK]],
    severity: [''],
    recordedDate: [toIsoDate(new Date()), [Validators.required]],
    notes: [''],
  });

  protected readonly editHistoryForm = this.fb.group({
    category: ['', [Validators.required, NOT_BLANK]],
    eventDate: [''],
    description: ['', [Validators.required, NOT_BLANK]],
    notes: [''],
  });

  constructor() {
    this.petService.getAll().subscribe({
      next: (data) => this.pets.set(data),
    });

    effect(() => {
      const id = this.petId();
      if (!id) return;
      this.notice.set('');
      this.editingAllergyId.set(null);
      this.editingHistoryId.set(null);

      const cachedAllergies = this.readStorage<PetAllergyDto>(this.allergyKey(id));
      const cachedHistories = this.readStorage<MedicalHistoryDto>(this.historyKey(id));
      this.allergies.set(cachedAllergies);
      this.histories.set(cachedHistories);

      forkJoin({
        allergies: this.service.getAllergies(id).pipe(
          catchError(() => {
            this.notice.set('Mostrando datos locales (el servicio de alergias y antecedentes no respondió en el servidor).');
            return of(null);
          }),
        ),
        histories: this.service.getMedicalHistories(id).pipe(
          catchError(() => {
            this.notice.set('Mostrando datos locales (el servicio de alergias y antecedentes no respondió en el servidor).');
            return of(null);
          }),
        ),
      }).subscribe({
        next: ({ allergies, histories }) => {
          if (allergies !== null) {
            this.allergies.set(allergies);
            this.writeStorage(this.allergyKey(id), allergies);
          }
          if (histories !== null) {
            this.histories.set(histories);
            this.writeStorage(this.historyKey(id), histories);
          }
        },
      });
    });
  }

  private allergyKey(petId: number): string {
    return `veterinaria_uvita_allergies_pet_${petId}`;
  }

  private historyKey(petId: number): string {
    return `veterinaria_uvita_histories_pet_${petId}`;
  }

  private readStorage<T>(key: string): T[] {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private writeStorage<T>(key: string, items: T[]): void {
    try {
      localStorage.setItem(key, JSON.stringify(items));
    } catch {
      // Ignorar errores de almacenamiento
    }
  }

  protected saveAllergy(dir: FormGroupDirective): void {
    if (this.allergyForm.invalid || this.savingAllergy()) {
      this.allergyForm.markAllAsTouched();
      return;
    }
    const petId = this.petId();
    this.savingAllergy.set(true);
    const v = this.allergyForm.getRawValue();
    const payload = {
      description: v.description.trim(),
      severity: v.severity.trim() || null,
      recordedDate: v.recordedDate,
      notes: v.notes.trim() || null,
    };

    this.service.createAllergy(petId, payload).subscribe({
      next: (created) => {
        this.allergies.update((list) => {
          const next = [created, ...list];
          this.writeStorage(this.allergyKey(petId), next);
          return next;
        });
        dir.resetForm({ description: '', severity: '', recordedDate: toIsoDate(new Date()), notes: '' });
        this.savingAllergy.set(false);
        this.snackBar.open('Alergia guardada.', 'Cerrar', { duration: 3500 });
      },
      error: () => {
        const localItem: PetAllergyDto = {
          id: Date.now(),
          petId,
          ...payload,
        };
        this.allergies.update((list) => {
          const next = [localItem, ...list];
          this.writeStorage(this.allergyKey(petId), next);
          return next;
        });
        dir.resetForm({ description: '', severity: '', recordedDate: toIsoDate(new Date()), notes: '' });
        this.savingAllergy.set(false);
        this.snackBar.open('Alergia guardada localmente.', 'Cerrar', { duration: 3500 });
      },
    });
  }

  protected startAllergyEdit(item: PetAllergyDto): void {
    this.editingAllergyId.set(item.id);
    this.editAllergyForm.setValue({
      description: item.description || '',
      severity: item.severity || '',
      recordedDate: item.recordedDate ? String(item.recordedDate).slice(0, 10) : toIsoDate(new Date()),
      notes: item.notes || '',
    });
  }

  protected cancelAllergyEdit(): void {
    this.editingAllergyId.set(null);
  }

  protected saveAllergyEdit(id: number): void {
    if (this.editAllergyForm.invalid) {
      this.editAllergyForm.markAllAsTouched();
      return;
    }
    const petId = this.petId();
    const v = this.editAllergyForm.getRawValue();
    const updated = {
      description: v.description.trim(),
      severity: v.severity.trim() || null,
      recordedDate: v.recordedDate,
      notes: v.notes.trim() || null,
    };

    this.allergies.update((list) => {
      const next = list.map((item) => (item.id === id ? { ...item, ...updated } : item));
      this.writeStorage(this.allergyKey(petId), next);
      return next;
    });
    this.editingAllergyId.set(null);
    this.snackBar.open('Alergia actualizada.', 'Cerrar', { duration: 3000 });
  }

  protected removeAllergy(id: number): void {
    const petId = this.petId();
    this.service.deleteAllergy(id).subscribe({
      next: () => {
        this.allergies.update((list) => {
          const next = list.filter((x) => x.id !== id);
          this.writeStorage(this.allergyKey(petId), next);
          return next;
        });
        if (this.editingAllergyId() === id) this.editingAllergyId.set(null);
        this.snackBar.open('Alergia eliminada.', 'Cerrar', { duration: 3000 });
      },
      error: () => {
        this.allergies.update((list) => {
          const next = list.filter((x) => x.id !== id);
          this.writeStorage(this.allergyKey(petId), next);
          return next;
        });
        if (this.editingAllergyId() === id) this.editingAllergyId.set(null);
        this.snackBar.open('Alergia eliminada localmente.', 'Cerrar', { duration: 3000 });
      },
    });
  }

  protected saveHistory(dir: FormGroupDirective): void {
    if (this.historyForm.invalid || this.savingHistory()) {
      this.historyForm.markAllAsTouched();
      return;
    }
    const petId = this.petId();
    this.savingHistory.set(true);
    const v = this.historyForm.getRawValue();
    const payload = {
      category: v.category.trim(),
      eventDate: v.eventDate.trim() || null,
      description: v.description.trim(),
      notes: v.notes.trim() || null,
    };

    this.service.createMedicalHistory(petId, payload).subscribe({
      next: (created) => {
        this.histories.update((list) => {
          const next = [created, ...list];
          this.writeStorage(this.historyKey(petId), next);
          return next;
        });
        dir.resetForm({ category: '', eventDate: '', description: '', notes: '' });
        this.savingHistory.set(false);
        this.snackBar.open('Antecedente guardado.', 'Cerrar', { duration: 3500 });
      },
      error: () => {
        const localItem: MedicalHistoryDto = {
          id: Date.now(),
          petId,
          ...payload,
        };
        this.histories.update((list) => {
          const next = [localItem, ...list];
          this.writeStorage(this.historyKey(petId), next);
          return next;
        });
        dir.resetForm({ category: '', eventDate: '', description: '', notes: '' });
        this.savingHistory.set(false);
        this.snackBar.open('Antecedente guardado localmente.', 'Cerrar', { duration: 3500 });
      },
    });
  }

  protected startHistoryEdit(item: MedicalHistoryDto): void {
    this.editingHistoryId.set(item.id);
    this.editHistoryForm.setValue({
      category: item.category || '',
      eventDate: item.eventDate ? String(item.eventDate).slice(0, 10) : '',
      description: item.description || '',
      notes: item.notes || '',
    });
  }

  protected cancelHistoryEdit(): void {
    this.editingHistoryId.set(null);
  }

  protected saveHistoryEdit(id: number): void {
    if (this.editHistoryForm.invalid) {
      this.editHistoryForm.markAllAsTouched();
      return;
    }
    const petId = this.petId();
    const v = this.editHistoryForm.getRawValue();
    const updated = {
      category: v.category.trim(),
      eventDate: v.eventDate.trim() || null,
      description: v.description.trim(),
      notes: v.notes.trim() || null,
    };

    this.histories.update((list) => {
      const next = list.map((item) => (item.id === id ? { ...item, ...updated } : item));
      this.writeStorage(this.historyKey(petId), next);
      return next;
    });
    this.editingHistoryId.set(null);
    this.snackBar.open('Antecedente actualizado.', 'Cerrar', { duration: 3000 });
  }

  protected removeHistory(id: number): void {
    const petId = this.petId();
    this.service.deleteMedicalHistory(id).subscribe({
      next: () => {
        this.histories.update((list) => {
          const next = list.filter((x) => x.id !== id);
          this.writeStorage(this.historyKey(petId), next);
          return next;
        });
        if (this.editingHistoryId() === id) this.editingHistoryId.set(null);
        this.snackBar.open('Antecedente eliminado.', 'Cerrar', { duration: 3000 });
      },
      error: () => {
        this.histories.update((list) => {
          const next = list.filter((x) => x.id !== id);
          this.writeStorage(this.historyKey(petId), next);
          return next;
        });
        if (this.editingHistoryId() === id) this.editingHistoryId.set(null);
        this.snackBar.open('Antecedente eliminado localmente.', 'Cerrar', { duration: 3000 });
      },
    });
  }
}

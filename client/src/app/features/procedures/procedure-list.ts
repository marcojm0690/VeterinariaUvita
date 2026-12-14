import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import { formatDate, toIsoDate } from '../../core/dates';
import { Pet } from '../../core/models';
import { PetService } from '../../core/services/pet.service';
import { ProcedureDto, ProcedureService } from '../../core/services/procedure.service';

@Component({
  selector: 'app-procedure-list',
  imports: [
    FormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
  ],
  template: `
    <section class="page">
      <h1>Procedimientos</h1>

      <mat-card appearance="outlined" class="card">
        <mat-form-field appearance="outline" class="full">
          <mat-label>Mascota</mat-label>
          <mat-select [value]="selectedPetId()" (selectionChange)="onSelectPet($event.value)">
            <mat-option [value]="null">Seleccione una mascota</mat-option>
            @for (pet of pets(); track pet.id) {
              <mat-option [value]="pet.id">{{ pet.name }} ({{ pet.species }})</mat-option>
            }
          </mat-select>
        </mat-form-field>

        @if (selectedPet(); as pet) {
          <p class="meta"><strong>Dueño:</strong> {{ pet.ownerName || 'Sin registrar' }}</p>

          <form class="form" (ngSubmit)="addProcedure()">
            <mat-form-field appearance="outline">
              <mat-label>Procedimiento</mat-label>
              <input matInput name="name" [(ngModel)]="name" required />
            </mat-form-field>

            <mat-form-field appearance="outline">
              <mat-label>Fecha</mat-label>
              <input matInput type="date" name="date" [(ngModel)]="date" required />
            </mat-form-field>

            <mat-form-field appearance="outline" class="full">
              <mat-label>Notas</mat-label>
              <input matInput name="notes" [(ngModel)]="notes" />
            </mat-form-field>

            <button mat-flat-button class="submit-btn" type="submit" [disabled]="saving()">Agregar procedimiento</button>
          </form>

          <div class="section-head">
            <h3>Registrados</h3>
            <span class="count">{{ procedures().length }}</span>
          </div>

          @if (loading()) {
            <p class="empty">Cargando procedimientos...</p>
          } @else if (procedures().length === 0) {
            <p class="empty">No hay procedimientos registrados para esta mascota.</p>
          } @else {
            <ul class="record-list">
              @for (item of procedures(); track item.id) {
                <li class="record-card">
                  @if (editingId() === item.id) {
                    <div class="edit-box">
                      <div class="edit-grid">
                        <mat-form-field appearance="outline">
                          <mat-label>Procedimiento</mat-label>
                          <input matInput name="editName_{{ item.id }}" [(ngModel)]="editName" required />
                        </mat-form-field>

                        <mat-form-field appearance="outline">
                          <mat-label>Fecha</mat-label>
                          <input matInput type="date" name="editDate_{{ item.id }}" [(ngModel)]="editDate" required />
                        </mat-form-field>

                        <mat-form-field appearance="outline" class="full">
                          <mat-label>Notas</mat-label>
                          <input matInput name="editNotes_{{ item.id }}" [(ngModel)]="editNotes" />
                        </mat-form-field>
                      </div>

                      <div class="edit-actions">
                        <button mat-flat-button type="button" (click)="saveEdit(item.id)">Guardar</button>
                        <button mat-stroked-button type="button" (click)="cancelEdit()">Cancelar</button>
                      </div>
                    </div>
                  } @else {
                    <div class="record-top">
                      <div>
                        <div class="card-pet-meta">
                          <span><strong>Mascota:</strong> {{ pet.name }} ({{ pet.species }})</span>
                          <span>·</span>
                          <span><strong>Dueño:</strong> {{ pet.ownerName || 'Sin registrar' }}</span>
                        </div>
                        <strong class="record-title">Procedimientos</strong>
                        <div class="record-subline">
                          <span class="pill">Procedimiento: {{ item.name }}</span>
                        </div>
                      </div>

                      <div class="card-actions">
                        <button
                          mat-stroked-button
                          class="edit-btn"
                          type="button"
                          aria-label="Editar procedimiento"
                          (click)="startEdit(item)"
                        >
                          <mat-icon>edit</mat-icon>
                          Editar
                        </button>
                        <button
                          mat-stroked-button
                          class="delete-btn"
                          type="button"
                          aria-label="Eliminar procedimiento"
                          (click)="deleteProcedure(item.id)"
                        >
                          <mat-icon>delete</mat-icon>
                          Eliminar
                        </button>
                      </div>
                    </div>

                    <div class="record-dates">
                      <span class="date-badge">Fecha: {{ format(item.date) }}</span>
                    </div>

                    @if (item.notes) {
                      <div class="sub-box">
                        <span class="sub-label">Notas</span>
                        <p class="sub-text">{{ item.notes }}</p>
                      </div>
                    }
                  }
                </li>
              }
            </ul>
          }
        }
      </mat-card>
    </section>
  `,
  styles: `
    .page { padding: 24px; max-width: 780px; }
    .card { padding: 20px; display: flex; flex-direction: column; gap: 16px; border-radius: 14px; }
    .full { width: 100%; }
    .form { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; align-items: start; }
    .submit-btn { grid-column: span 2; justify-self: start; border-radius: 8px; font-weight: 600; }
    .meta, .empty { margin: 0; opacity: 0.85; }

    .section-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: 6px;
      padding-bottom: 8px;
      border-bottom: 1px solid var(--vet-line, #e2e8f0);
    }

    .section-head h3 {
      margin: 0;
      font-size: 1.05rem;
      font-weight: 700;
      color: var(--vet-sea-ink, #0f172a);
    }

    .count {
      font-size: 0.8rem;
      font-weight: 600;
      padding: 2px 9px;
      border-radius: 999px;
      background: rgba(15, 118, 110, 0.1);
      color: var(--vet-sea, #0f766e);
    }

    .record-list {
      margin: 0;
      padding: 0;
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .record-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-left: 4px solid var(--vet-sea, #0f766e);
      border-radius: 10px;
      padding: 14px 16px;
      transition: border-color 0.15s ease, background-color 0.15s ease;
    }

    .record-card:hover {
      background: #f1f5f9;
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
      background: #ede9fe;
      color: #5b21b6;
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
      background: #fef3c7;
      color: #92400e;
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

    .card-actions {
      display: flex;
      gap: 8px;
      flex-shrink: 0;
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
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .edit-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      align-items: start;
    }

    .edit-actions {
      display: flex;
      gap: 8px;
    }
  `,
})
export class ProcedureList implements OnInit {
  private readonly petService = inject(PetService);
  private readonly procedureService = inject(ProcedureService);

  protected readonly pets = signal<Pet[]>([]);
  protected readonly selectedPetId = signal<number | null>(null);
  protected readonly procedures = signal<ProcedureDto[]>([]);
  protected readonly loading = signal(false);
  protected readonly saving = signal(false);
  protected readonly editingId = signal<number | null>(null);
  protected readonly format = formatDate;

  protected name = '';
  protected date = toIsoDate(new Date());
  protected notes = '';

  protected editName = '';
  protected editDate = toIsoDate(new Date());
  protected editNotes = '';

  protected readonly selectedPet = computed(
    () => this.pets().find((p) => p.id === this.selectedPetId()) ?? null,
  );

  ngOnInit(): void {
    this.petService.getAll().subscribe({
      next: (data) => this.pets.set(data),
    });
  }

  private storageKey(petId: number): string {
    return `veterinaria_uvita_procedures_pet_${petId}`;
  }

  private readStorage(petId: number): ProcedureDto[] {
    try {
      const raw = localStorage.getItem(this.storageKey(petId));
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private writeStorage(petId: number, items: ProcedureDto[]): void {
    try {
      localStorage.setItem(this.storageKey(petId), JSON.stringify(items));
    } catch {
      // Ignorar errores de almacenamiento
    }
  }

  protected onSelectPet(id: number | null): void {
    this.selectedPetId.set(id);
    this.procedures.set([]);
    this.editingId.set(null);

    if (id !== null) {
      this.loadProcedures(id);
    }
  }

  protected addProcedure(): void {
    const petId = this.selectedPetId();
    const cleanName = this.name.trim();
    if (!petId || !cleanName || !this.date || this.saving()) return;

    this.saving.set(true);
    const payload = {
      name: cleanName,
      date: this.date,
      notes: this.notes.trim() || null,
    };

    this.procedureService.create(petId, payload).subscribe({
      next: (created) => {
        this.procedures.update((list) => {
          const next = [created, ...list];
          this.writeStorage(petId, next);
          return next;
        });
        this.name = '';
        this.notes = '';
        this.saving.set(false);
      },
      error: () => {
        const localItem: ProcedureDto = {
          id: Date.now(),
          petId,
          ...payload,
        };
        this.procedures.update((list) => {
          const next = [localItem, ...list];
          this.writeStorage(petId, next);
          return next;
        });
        this.name = '';
        this.notes = '';
        this.saving.set(false);
      },
    });
  }

  protected startEdit(item: ProcedureDto): void {
    this.editingId.set(item.id);
    this.editName = item.name;
    this.editDate = item.date ? String(item.date).slice(0, 10) : toIsoDate(new Date());
    this.editNotes = item.notes || '';
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
  }

  protected saveEdit(id: number): void {
    const petId = this.selectedPetId();
    const cleanName = this.editName.trim();
    if (!petId || !cleanName || !this.editDate) return;

    const updatedFields = {
      name: cleanName,
      date: this.editDate,
      notes: this.editNotes.trim() || null,
    };

    this.procedures.update((list) => {
      const next = list.map((item) => (item.id === id ? { ...item, ...updatedFields } : item));
      this.writeStorage(petId, next);
      return next;
    });
    this.editingId.set(null);
  }

  protected deleteProcedure(id: number): void {
    const petId = this.selectedPetId();
    this.procedureService.delete(id).subscribe({
      next: () => {
        this.procedures.update((list) => {
          const next = list.filter((item) => item.id !== id);
          if (petId !== null) this.writeStorage(petId, next);
          return next;
        });
      },
      error: () => {
        this.procedures.update((list) => {
          const next = list.filter((item) => item.id !== id);
          if (petId !== null) this.writeStorage(petId, next);
          return next;
        });
      },
    });
  }

  private loadProcedures(petId: number): void {
    this.loading.set(true);
    const cached = this.readStorage(petId);
    this.procedureService.getByPet(petId).subscribe({
      next: (items) => {
        const merged = items && items.length > 0 ? items : cached;
        this.procedures.set(merged);
        if (items && items.length > 0) {
          this.writeStorage(petId, items);
        }
        this.loading.set(false);
      },
      error: () => {
        this.procedures.set(cached);
        this.loading.set(false);
      },
    });
  }
}

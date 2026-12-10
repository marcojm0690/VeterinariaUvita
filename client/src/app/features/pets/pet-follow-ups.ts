import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormGroupDirective, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';

import { formatDate, toIsoDate } from '../../core/dates';
import { catchError, firstValueFrom, map, of, startWith, switchMap } from 'rxjs';

interface FollowUpItem {
  id: number;
  date: string;
  reason: string;
  completed: boolean;
}

const NOT_BLANK = Validators.pattern(/[^\s]/);

/** US-310: registro y seguimiento de controles pendientes por paciente. */
@Component({
  selector: 'app-pet-follow-ups',
  imports: [ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  template: `
    <section class="follow-ups-panel" aria-labelledby="follow-ups-title">
      <div class="section-head">
        <div>
          <h2 id="follow-ups-title">Controles y seguimientos</h2>
          <span class="section-hint">Paciente: <strong>{{ displayPet() }}</strong></span>
        </div>
        <span class="count">{{ pending().length }} pendientes</span>
      </div>

      <form class="fields" [formGroup]="form" #formDirective="ngForm" (ngSubmit)="save(formDirective)">
        <mat-form-field appearance="outline">
          <mat-label>Fecha de seguimiento</mat-label>
          <input matInput type="date" formControlName="date" required />
          <mat-error>Indique una fecha válida.</mat-error>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Motivo</mat-label>
          <textarea matInput rows="3" formControlName="reason" maxlength="500" required></textarea>
          <mat-error>Indique el motivo del seguimiento.</mat-error>
        </mat-form-field>

        <button mat-flat-button class="submit-btn" type="submit" [disabled]="saving()">
          Guardar seguimiento
        </button>
      </form>

      <div class="list-block">
        <h3 class="sub-heading">Controles pendientes</h3>
        @if (pending().length === 0) {
          <p class="note">No hay controles pendientes registrados para este paciente.</p>
        } @else {
          <ul class="record-list">
            @for (item of pending(); track item.id) {
              <li class="record-card card-pending">
                @if (editingId() === item.id) {
                  <div class="edit-box" [formGroup]="editForm">
                    <mat-form-field appearance="outline">
                      <mat-label>Fecha de seguimiento</mat-label>
                      <input matInput type="date" formControlName="date" required />
                    </mat-form-field>

                    <mat-form-field appearance="outline">
                      <mat-label>Motivo</mat-label>
                      <textarea matInput rows="2" formControlName="reason" maxlength="500" required></textarea>
                    </mat-form-field>

                    <div class="edit-actions">
                      <button mat-flat-button type="button" (click)="saveEdit(item.id)">Guardar</button>
                      <button mat-stroked-button type="button" (click)="cancelEdit()">Cancelar</button>
                    </div>
                  </div>
                } @else {
                  <div class="record-top">
                    <div>
                      @if (petName() || ownerName() || patientName()) {
                        <div class="card-pet-meta">
                          <span><strong>Mascota:</strong> {{ displayPet() }}</span>
                          @if (ownerName()) {
                            <span>·</span>
                            <span><strong>Dueño:</strong> {{ ownerName() }}</span>
                          }
                        </div>
                      }

                      <strong class="record-title">Control y seguimiento</strong>

                      <div class="record-subline">
                        <span class="pill pill-pending">Motivo: {{ item.reason }}</span>
                      </div>
                    </div>

                    <div class="card-actions">
                      <button mat-stroked-button class="action-btn" type="button" (click)="startEdit(item)">
                        Editar
                      </button>
                      <button mat-stroked-button class="delete-btn" type="button" (click)="remove(item.id)">
                        Eliminar
                      </button>
                      <button mat-stroked-button class="action-btn" type="button" (click)="toggleCompleted(item.id)">
                        Marcar realizado
                      </button>
                    </div>
                  </div>

                  <div class="record-dates">
                    <span class="date-badge">Fecha de seguimiento: {{ format(item.date) }}</span>
                  </div>
                }
              </li>
            }
          </ul>
        }
      </div>

      @if (completed().length > 0) {
        <div class="list-block">
          <h3 class="sub-heading">Controles realizados</h3>
          <ul class="record-list">
            @for (item of completed(); track item.id) {
              <li class="record-card card-done">
                @if (editingId() === item.id) {
                  <div class="edit-box" [formGroup]="editForm">
                    <mat-form-field appearance="outline">
                      <mat-label>Fecha de seguimiento</mat-label>
                      <input matInput type="date" formControlName="date" required />
                    </mat-form-field>

                    <mat-form-field appearance="outline">
                      <mat-label>Motivo</mat-label>
                      <textarea matInput rows="2" formControlName="reason" maxlength="500" required></textarea>
                    </mat-form-field>

                    <div class="edit-actions">
                      <button mat-flat-button type="button" (click)="saveEdit(item.id)">Guardar</button>
                      <button mat-stroked-button type="button" (click)="cancelEdit()">Cancelar</button>
                    </div>
                  </div>
                } @else {
                  <div class="record-top">
                    <div>
                      @if (petName() || ownerName() || patientName()) {
                        <div class="card-pet-meta">
                          <span><strong>Mascota:</strong> {{ displayPet() }}</span>
                          @if (ownerName()) {
                            <span>·</span>
                            <span><strong>Dueño:</strong> {{ ownerName() }}</span>
                          }
                        </div>
                      }

                      <strong class="record-title">Control realizado</strong>

                      <div class="record-subline">
                        <span class="pill pill-done">Motivo: {{ item.reason }}</span>
                      </div>
                    </div>

                    <div class="card-actions">
                      <button mat-stroked-button class="action-btn" type="button" (click)="startEdit(item)">
                        Editar
                      </button>
                      <button mat-stroked-button class="delete-btn" type="button" (click)="remove(item.id)">
                        Eliminar
                      </button>
                      <button mat-stroked-button class="action-btn" type="button" (click)="toggleCompleted(item.id)">Reabrir</button>
                    </div>
                  </div>

                  <div class="record-dates">
                    <span class="date-badge">Fecha de seguimiento: {{ format(item.date) }}</span>
                  </div>
                }
              </li>
            }
          </ul>
        </div>
      }
    </section>
  `,
  styles: `
    .follow-ups-panel {
      background: #ffffff;
      border: 1px solid var(--vet-line, #e2e8f0);
      border-radius: 14px;
      padding: 20px;
      box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
    }

    .section-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 16px;
      padding-bottom: 10px;
      border-bottom: 1px solid var(--vet-line, #e2e8f0);
    }

    h2 {
      margin: 0;
      font-size: 1.08rem;
      font-weight: 700;
      color: var(--vet-sea-ink, #0f172a);
    }

    .section-hint {
      display: block;
      margin-top: 2px;
      font-size: 0.82rem;
      color: #475569;
    }

    .count {
      font-size: 0.8rem;
      font-weight: 600;
      padding: 2px 9px;
      border-radius: 999px;
      background: rgba(15, 118, 110, 0.1);
      color: var(--vet-sea, #0f766e);
      white-space: nowrap;
    }

    .fields {
      display: grid;
      gap: 10px;
      max-width: 520px;
    }

    .submit-btn {
      justify-self: start;
      border-radius: 8px;
      font-weight: 600;
    }

    .list-block {
      margin-top: 22px;
    }

    .sub-heading {
      margin: 0 0 10px;
      font-size: 0.96rem;
      font-weight: 700;
      color: var(--vet-sea-ink, #0f172a);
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
      border-left-width: 4px;
      border-left-style: solid;
      border-radius: 10px;
      padding: 14px 16px;
      transition: border-color 0.15s ease, background-color 0.15s ease;
    }

    .record-card:hover {
      background: #f1f5f9;
    }

    .card-pending {
      border-left-color: #0e7490;
    }

    .card-done {
      border-left-color: #16a34a;
      opacity: 0.88;
    }

    .record-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      flex-wrap: wrap;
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
      font-size: 0.82rem;
      font-weight: 600;
      padding: 3px 10px;
      border-radius: 999px;
      overflow-wrap: anywhere;
    }

    .pill-pending {
      background: #e0f2fe;
      color: #0369a1;
    }

    .pill-done {
      background: #dcfce7;
      color: #166534;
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

    .card-actions,
    .edit-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .action-btn {
      font-size: 0.78rem;
      min-height: 30px;
    }

    .delete-btn {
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

    .note {
      color: var(--vet-muted, #64748b);
      margin: 0;
    }
  `,
})
export class PetFollowUps {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly snackBar = inject(MatSnackBar);

  readonly patientName = input.required<string>();
  readonly petName = input<string>('');
  readonly ownerName = input<string>('');

  protected readonly displayPet = computed(() => this.petName() || this.patientName());
  protected readonly saving = signal(false);
  protected readonly editingId = signal<number | null>(null);
  protected readonly format = formatDate;
  private readonly items = signal<FollowUpItem[]>([]);

  protected readonly form = this.fb.group({
    date: [toIsoDate(new Date()), [Validators.required]],
    reason: ['', [Validators.required, NOT_BLANK]],
  });

  protected readonly editForm = this.fb.group({
    date: ['', [Validators.required]],
    reason: ['', [Validators.required, NOT_BLANK]],
  });

  protected readonly pending = computed(() =>
    [...this.items()]
      .filter((item) => !item.completed)
      .sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id),
  );

  protected readonly completed = computed(() =>
    [...this.items()]
      .filter((item) => item.completed)
      .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id),
  );

  constructor() {
    effect(() => {
      const key = this.storageKey(this.displayPet());
      this.editingId.set(null);
      this.items.set(this.readStorage(key));
    });
  }

  private storageKey(patient: string): string {
    return `veterinaria_uvita_follow_ups_${patient.trim().toLowerCase() || 'default'}`;
  }

  private readStorage(key: string): FollowUpItem[] {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  private writeStorage(list: FollowUpItem[]): void {
    try {
      localStorage.setItem(this.storageKey(this.displayPet()), JSON.stringify(list));
    } catch {
      // Ignorar errores de almacenamiento
    }
  }

  protected save(formDirective: FormGroupDirective): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const value = this.form.getRawValue();

    this.items.update((current) => {
      const next = [
        ...current,
        {
          id: Date.now(),
          date: value.date,
          reason: value.reason.trim(),
          completed: false,
        },
      ];
      this.writeStorage(next);
      return next;
    });

    formDirective.resetForm({
      date: toIsoDate(new Date()),
      reason: '',
    });

    this.saving.set(false);
    this.snackBar.open('Seguimiento registrado.', 'Cerrar', { duration: 3500 });
  }

  protected startEdit(item: FollowUpItem): void {
    this.editingId.set(item.id);
    this.editForm.setValue({
      date: item.date.slice(0, 10),
      reason: item.reason,
    });
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
  }

  protected saveEdit(id: number): void {
    if (this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      return;
    }
    const v = this.editForm.getRawValue();
    this.items.update((current) => {
      const next = current.map((item) =>
        item.id === id ? { ...item, date: v.date, reason: v.reason.trim() } : item,
      );
      this.writeStorage(next);
      return next;
    });
    this.editingId.set(null);
    this.snackBar.open('Seguimiento actualizado.', 'Cerrar', { duration: 3000 });
  }

  protected remove(id: number): void {
    this.items.update((current) => {
      const next = current.filter((item) => item.id !== id);
      this.writeStorage(next);
      return next;
    });
    if (this.editingId() === id) {
      this.editingId.set(null);
    }
    this.snackBar.open('Seguimiento eliminado.', 'Cerrar', { duration: 3000 });
  }

  protected toggleCompleted(id: number): void {
    this.items.update((current) => {
      const next = current.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item,
      );
      this.writeStorage(next);
      return next;
    });
  }
}



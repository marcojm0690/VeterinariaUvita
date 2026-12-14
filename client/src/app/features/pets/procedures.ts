import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import {
  AbstractControl,
  FormGroupDirective,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { forkJoin } from 'rxjs';

import { formatDate, toIsoDate } from '../../core/dates';
import { Procedure, ProcedureType, Veterinarian } from '../../core/models';
import { ProcedureService } from '../../core/services/procedure.service';
import { VeterinarianService } from '../../core/services/veterinarian.service';

// No acepta textos formados solo por espacios.
const NOT_BLANK = Validators.pattern(/[^\s]/);

function notInFuture(control: AbstractControl<string>): ValidationErrors | null {
  return control.value > toIsoDate(new Date()) ? { future: true } : null;
}

/** Nombres en español de cada tipo de procedimiento. */
export const PROCEDURE_TYPES: { value: ProcedureType; label: string }[] = [
  { value: 'Surgery', label: 'Cirugía' },
  { value: 'Vaccination', label: 'Vacunación' },
  { value: 'DentalCleaning', label: 'Limpieza dental' },
  { value: 'Sterilization', label: 'Esterilización' },
  { value: 'Other', label: 'Otro' },
];

/** US-307: registro y listado de procedimientos veterinarios dentro del detalle de la mascota. */
@Component({
  selector: 'app-procedures',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  template: `
    <h2>Procedimientos veterinarios</h2>

    @switch (status()) {
      @case ('loading') {
        <p class="note">Cargando procedimientos...</p>
      }
      @case ('unavailable') {
        <p class="note">El registro de procedimientos todavía no está disponible en el servidor.</p>
      }
      @case ('error') {
        <p class="note">No se pudieron cargar los procedimientos. Intente de nuevo más tarde.</p>
      }
      @default {
        @if (veterinarians().length === 0) {
          <p class="note">
            No hay veterinarios registrados. Se necesita uno para registrar un procedimiento.
          </p>
        } @else {
          <form [formGroup]="form" #formDirective="ngForm" (ngSubmit)="save(formDirective)">
            <mat-form-field>
              <mat-label>Tipo</mat-label>
              <mat-select formControlName="type">
                @for (t of types; track t.value) {
                  <mat-option [value]="t.value">{{ t.label }}</mat-option>
                }
              </mat-select>
              <mat-error>Seleccione el tipo.</mat-error>
            </mat-form-field>

            <mat-form-field>
              <mat-label>Procedimiento</mat-label>
              <input matInput formControlName="name" maxlength="150" />
              <mat-error>Indique el procedimiento realizado.</mat-error>
            </mat-form-field>

            <mat-form-field>
              <mat-label>Fecha</mat-label>
              <input matInput type="date" formControlName="date" [max]="today" />
              <mat-error>Indique una fecha que no sea futura.</mat-error>
            </mat-form-field>

            <mat-form-field>
              <mat-label>Veterinario responsable</mat-label>
              <mat-select formControlName="veterinarianId">
                @for (v of veterinarians(); track v.id) {
                  <mat-option [value]="v.id">{{ v.firstName }} {{ v.lastName }}</mat-option>
                }
              </mat-select>
              <mat-error>Seleccione el veterinario.</mat-error>
            </mat-form-field>

            <mat-form-field class="wide">
              <mat-label>Observaciones (opcional)</mat-label>
              <textarea matInput rows="3" formControlName="notes" maxlength="2000"></textarea>
            </mat-form-field>

            <button mat-flat-button type="submit" [disabled]="saving()">
              Registrar procedimiento
            </button>
          </form>
        }

        <ul>
          @for (p of sorted(); track p.id) {
            <li>
              <strong>{{ format(p.date) }}</strong> · <span class="chip">{{ typeLabel(p.type) }}</span>
              {{ p.name }}
              @if (p.notes) {
                <p>{{ p.notes }}</p>
              }
              <small>Responsable: {{ veterinarianName(p.veterinarianId) }}</small>
            </li>
          } @empty {
            <li class="note">Aún no hay procedimientos registrados.</li>
          }
        </ul>
      }
    }
  `,
  styles: `
    h2 {
      margin: 0 0 12px;
      font-size: 1.1rem;
      color: var(--vet-navy);
    }
    form {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 4px 16px;
    }
    .wide,
    button {
      grid-column: 1 / -1;
    }
    button {
      justify-self: end;
    }
    ul {
      margin: 16px 0 0;
      padding: 0;
      list-style: none;
    }
    li {
      padding: 12px 0;
      border-top: 1px dotted var(--vet-line);
    }
    li p {
      margin: 4px 0;
      white-space: pre-line;
      overflow-wrap: anywhere;
    }
    .chip {
      display: inline-block;
      padding: 1px 10px;
      font-size: 0.85rem;
      font-weight: 600;
      color: var(--vet-sea-ink);
      background: var(--vet-sand);
      border: 1px solid var(--vet-line);
      border-radius: 999px;
    }
    .note,
    small {
      color: var(--vet-muted);
    }
  `,
})
export class Procedures implements OnInit {
  private readonly service = inject(ProcedureService);
  private readonly vets = inject(VeterinarianService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly fb = inject(NonNullableFormBuilder);

  readonly petId = input.required<number>();

  protected readonly status = signal<'loading' | 'ready' | 'unavailable' | 'error'>('loading');
  protected readonly saving = signal(false);
  protected readonly veterinarians = signal<Veterinarian[]>([]);
  private readonly procedures = signal<Procedure[]>([]);

  // Del más reciente al más antiguo.
  protected readonly sorted = computed(() =>
    [...this.procedures()].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id),
  );

  protected readonly types = PROCEDURE_TYPES;
  protected readonly today = toIsoDate(new Date());
  protected readonly format = formatDate;

  protected readonly form = this.fb.group({
    type: ['' as ProcedureType | '', Validators.required],
    name: ['', [Validators.required, NOT_BLANK]],
    date: [this.today, [Validators.required, notInFuture]],
    veterinarianId: [0, [Validators.required, Validators.min(1)]],
    notes: [''],
  });

  ngOnInit(): void {
    forkJoin({
      procedures: this.service.getByPet(this.petId()),
      veterinarians: this.vets.getAll(),
    }).subscribe({
      next: ({ procedures, veterinarians }) => {
        this.procedures.set(procedures);
        this.veterinarians.set(veterinarians);
        this.status.set('ready');
      },
      error: (error: HttpErrorResponse) =>
        this.status.set(error.status === 404 ? 'unavailable' : 'error'),
    });
  }

  protected typeLabel(type: ProcedureType): string {
    return PROCEDURE_TYPES.find((t) => t.value === type)?.label ?? type;
  }

  protected veterinarianName(id: number): string {
    const vet = this.veterinarians().find((v) => v.id === id);
    return vet ? `${vet.firstName} ${vet.lastName}` : `n.º ${id}`;
  }

  protected save(formDirective: FormGroupDirective): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    const notes = value.notes.trim();
    this.saving.set(true);
    this.service
      .create(this.petId(), {
        type: value.type as ProcedureType,
        name: value.name.trim(),
        date: value.date,
        veterinarianId: value.veterinarianId,
        notes: notes || null,
      })
      .subscribe({
        next: (created) => {
          this.procedures.update((list) => [...list, created]);
          formDirective.resetForm({
            type: '',
            name: '',
            date: this.today,
            veterinarianId: value.veterinarianId,
            notes: '',
          });
          this.saving.set(false);
          this.snackBar.open('Procedimiento registrado.', 'Cerrar', { duration: 4000 });
        },
        // El interceptor ya muestra el mensaje; se conserva lo escrito para reintentar.
        error: () => this.saving.set(false),
      });
  }
}

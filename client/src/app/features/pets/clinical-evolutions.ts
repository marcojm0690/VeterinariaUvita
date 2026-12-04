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
import { ClinicalEvolution, MedicalRecord } from '../../core/models';
import { ClinicalEvolutionService } from '../../core/services/clinical-evolution.service';
import { MedicalRecordService } from '../../core/services/medical-record.service';

// No acepta textos formados solo por espacios.
const NOT_BLANK = Validators.pattern(/[^\s]/);

function notInFuture(control: AbstractControl<string>): ValidationErrors | null {
  return control.value > toIsoDate(new Date()) ? { future: true } : null;
}

/** US-301: registro y listado de evoluciones clínicas dentro del detalle de la mascota. */
@Component({
  selector: 'app-clinical-evolutions',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  template: `
    <h2>Evolución clínica</h2>

    @switch (status()) {
      @case ('loading') {
        <p class="note">Cargando evoluciones...</p>
      }
      @case ('unavailable') {
        <p class="note">El registro de evoluciones todavía no está disponible en el servidor.</p>
      }
      @case ('error') {
        <p class="note">No se pudieron cargar las evoluciones. Intente de nuevo más tarde.</p>
      }
      @default {
        @if (consultations().length === 0) {
          <p class="note">
            Este paciente no tiene consultas registradas. Se necesita una para registrar una
            evolución.
          </p>
        } @else {
          <form [formGroup]="form" #formDirective="ngForm" (ngSubmit)="save(formDirective)">
            <mat-form-field class="wide">
              <mat-label>Consulta</mat-label>
              <mat-select formControlName="medicalRecordId">
                @for (c of consultations(); track c.id) {
                  <mat-option [value]="c.id">{{ consultationLabel(c.id) }}</mat-option>
                }
              </mat-select>
              <mat-error>Seleccione la consulta.</mat-error>
            </mat-form-field>

            <mat-form-field>
              <mat-label>Fecha</mat-label>
              <input matInput type="date" formControlName="date" [max]="today" />
              <mat-error>Indique una fecha que no sea futura.</mat-error>
            </mat-form-field>

            <mat-form-field>
              <mat-label>Responsable</mat-label>
              <input matInput formControlName="responsible" maxlength="150" />
              <mat-error>Indique quién es responsable.</mat-error>
            </mat-form-field>

            <mat-form-field class="wide">
              <mat-label>Cambios en la condición del paciente</mat-label>
              <textarea matInput rows="3" formControlName="description" maxlength="2000"></textarea>
              <mat-error>Describa la evolución.</mat-error>
            </mat-form-field>

            <button mat-flat-button type="submit" [disabled]="saving()">Registrar evolución</button>
          </form>
        }

        <ul>
          @for (e of sorted(); track e.id) {
            <li>
              <strong>{{ format(e.date) }}</strong> · {{ e.responsible }}
              <p>{{ e.description }}</p>
              <small>Consulta: {{ consultationLabel(e.medicalRecordId) }}</small>
            </li>
          } @empty {
            <li class="note">Aún no hay evoluciones registradas.</li>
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
    .note,
    small {
      color: var(--vet-muted);
    }
  `,
})
export class ClinicalEvolutions implements OnInit {
  private readonly service = inject(ClinicalEvolutionService);
  private readonly records = inject(MedicalRecordService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly fb = inject(NonNullableFormBuilder);

  readonly petId = input.required<number>();

  protected readonly status = signal<'loading' | 'ready' | 'unavailable' | 'error'>('loading');
  protected readonly saving = signal(false);
  protected readonly consultations = signal<MedicalRecord[]>([]);
  private readonly evolutions = signal<ClinicalEvolution[]>([]);

  // De la más reciente a la más antigua.
  protected readonly sorted = computed(() =>
    [...this.evolutions()].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id),
  );

  protected readonly today = toIsoDate(new Date());
  protected readonly format = formatDate;

  protected readonly form = this.fb.group({
    medicalRecordId: [0, [Validators.required, Validators.min(1)]],
    date: [this.today, [Validators.required, notInFuture]],
    responsible: ['', [Validators.required, NOT_BLANK]],
    description: ['', [Validators.required, NOT_BLANK]],
  });

  ngOnInit(): void {
    forkJoin({
      evolutions: this.service.getByPet(this.petId()),
      consultations: this.records.getByPet(this.petId()),
    }).subscribe({
      next: ({ evolutions, consultations }) => {
        this.evolutions.set(evolutions);
        this.consultations.set(consultations);
        this.status.set('ready');
      },
      error: (error: HttpErrorResponse) =>
        this.status.set(error.status === 404 ? 'unavailable' : 'error'),
    });
  }

  protected consultationLabel(id: number): string {
    const record = this.consultations().find((c) => c.id === id);
    return record ? `${formatDate(record.date)}: ${record.diagnosis}` : `n.º ${id}`;
  }

  protected save(formDirective: FormGroupDirective): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    const value = this.form.getRawValue();
    this.saving.set(true);
    this.service
      .create(this.petId(), {
        ...value,
        responsible: value.responsible.trim(),
        description: value.description.trim(),
      })
      .subscribe({
        next: (created) => {
          this.evolutions.update((list) => [...list, created]);
          formDirective.resetForm({
            medicalRecordId: 0,
            date: this.today,
            responsible: value.responsible,
            description: '',
          });
          this.saving.set(false);
          this.snackBar.open('Evolución registrada.', 'Cerrar', { duration: 4000 });
        },
        // El interceptor ya muestra el mensaje; se conserva lo escrito para reintentar.
        error: () => this.saving.set(false),
      });
  }
}

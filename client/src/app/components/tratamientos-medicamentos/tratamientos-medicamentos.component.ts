import { Component, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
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
import { catchError, forkJoin, map, Observable, of, startWith, switchMap, tap } from 'rxjs';

import { formatDate, toIsoDate } from '../../core/dates';
import { MedicalRecord, Treatment } from '../../core/models';
import { MedicalRecordService } from '../../core/services/medical-record.service';
import { TreatmentService } from '../../core/services/treatment.service';

/** Valor de la lista de consultas que indica que hay que crear una. */
const NEW_CONSULTATION = 0;

// No acepta textos formados solo por espacios.
const NOT_BLANK = Validators.pattern(/[^\s]/);

function notBeforeStart(control: AbstractControl<string>): ValidationErrors | null {
  const start = control.parent?.get('startDate')?.value;
  return control.value && start && control.value < start ? { beforeStart: true } : null;
}

/** US-305: registro de tratamientos y medicamentos prescritos dentro del detalle de la mascota. */
@Component({
  selector: 'app-tratamientos-medicamentos',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  templateUrl: './tratamientos-medicamentos.component.html',
  styleUrl: './tratamientos-medicamentos.component.scss',
})
export class TratamientosMedicamentosComponent {
  private readonly service = inject(TreatmentService);
  private readonly records = inject(MedicalRecordService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly fb = inject(NonNullableFormBuilder);

  readonly petId = input.required<number>();

  protected readonly newConsultation = NEW_CONSULTATION;
  protected readonly format = formatDate;
  protected readonly status = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly saving = signal(false);
  protected readonly consultations = signal<MedicalRecord[]>([]);
  protected readonly treatments = signal<Treatment[]>([]);

  protected readonly form = this.fb.group({
    medicalRecordId: [NEW_CONSULTATION],
    diagnosis: ['', [Validators.required, NOT_BLANK]],
    name: ['', [Validators.required, NOT_BLANK]],
    instructions: ['', [Validators.required, NOT_BLANK]],
    startDate: [toIsoDate(new Date()), Validators.required],
    endDate: ['', notBeforeStart],
  });

  constructor() {
    const { medicalRecordId, diagnosis, startDate, endDate } = this.form.controls;

    // El diagnóstico solo se pide cuando se va a crear la consulta.
    medicalRecordId.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((id) => (id === NEW_CONSULTATION ? diagnosis.enable() : diagnosis.disable()));
    startDate.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => endDate.updateValueAndValidity());

    // El detalle reutiliza este componente al cambiar de mascota.
    toObservable(this.petId)
      .pipe(
        tap(() => this.reset()),
        switchMap((petId) =>
          forkJoin({
            consultations: this.records.getByPet(petId),
            treatments: this.service.getByPet(petId),
          }).pipe(
            map((data) => ({ status: 'ready' as const, ...data })),
            // El interceptor ya muestra el mensaje del servidor.
            catchError(() =>
              of({ status: 'error' as const, consultations: [], treatments: [] }),
            ),
            startWith({ status: 'loading' as const, consultations: [], treatments: [] }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(({ status, consultations, treatments }) => {
        this.consultations.set(consultations);
        this.treatments.set(treatments);
        this.status.set(status);
      });
  }

  protected consultationLabel(record: MedicalRecord): string {
    return `${formatDate(record.date)}: ${record.diagnosis}`;
  }

  protected save(formDirective: FormGroupDirective): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    const petId = this.petId();
    const value = this.form.getRawValue();
    this.saving.set(true);

    this.consultationId(petId)
      .pipe(
        switchMap((medicalRecordId) =>
          this.service.create(petId, {
            medicalRecordId,
            name: value.name.trim(),
            instructions: value.instructions.trim(),
            startDate: value.startDate,
            // El tratamiento sigue activo durante todo su último día.
            endDate: value.endDate ? `${value.endDate}T23:59:59` : null,
          }),
        ),
      )
      .subscribe({
        next: (created) => {
          this.saving.set(false);
          this.snackBar.open('Tratamiento registrado.', 'Cerrar', { duration: 4000 });
          if (petId !== this.petId()) return;

          this.treatments.update((list) =>
            [created, ...list].sort((a, b) => b.startDate.localeCompare(a.startDate)),
          );
          formDirective.resetForm({
            medicalRecordId: created.medicalRecordId,
            diagnosis: '',
            name: '',
            instructions: '',
            startDate: toIsoDate(new Date()),
            endDate: '',
          });
        },
        // Se conserva lo escrito para reintentar.
        error: () => this.saving.set(false),
      });
  }

  /** La consulta elegida, o la que se crea en este momento. */
  private consultationId(petId: number): Observable<number> {
    const { medicalRecordId, diagnosis, startDate } = this.form.getRawValue();
    if (medicalRecordId !== NEW_CONSULTATION) return of(medicalRecordId);

    const today = toIsoDate(new Date());
    return this.records
      .create({
        petId,
        date: startDate < today ? startDate : today,
        diagnosis: diagnosis.trim(),
      })
      .pipe(
        tap((record) => {
          if (petId !== this.petId()) return;
          // Queda seleccionada: si falla el tratamiento, el reintento no la duplica.
          this.consultations.update((list) => [record, ...list]);
          this.form.controls.medicalRecordId.setValue(record.id);
        }),
        map((record) => record.id),
      );
  }

  private reset(): void {
    this.saving.set(false);
    this.form.reset();
  }
}

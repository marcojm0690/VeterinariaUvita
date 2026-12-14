import { HttpClient } from '@angular/common/http';
import { Component, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, combineLatest, map, of, startWith, switchMap } from 'rxjs';

import { environment } from '../../../environments/environment';

type TreatmentFilter = '' | 'activo' | 'finalizado';

interface Treatment {
  id: number;
  name: string;
  instructions: string;
  startDate: string;
  endDate: string | null;
}

interface TreatmentHistoryState {
  loading: boolean;
  error: boolean;
  treatments: Treatment[];
}

const loadingState: TreatmentHistoryState = {
  loading: true,
  error: false,
  treatments: []
};

@Component({
  selector: 'app-pet-treatment-history',
  template: `
    <section aria-labelledby="treatment-history-title">
      <h3 id="treatment-history-title">Historial de tratamientos</h3>

      <label for="treatment-history-filter">Estado</label>
      <select id="treatment-history-filter" #status (change)="setFilter(status.value)">
        <option value="">Todos</option>
        <option value="activo">Activos</option>
        <option value="finalizado">Finalizados</option>
      </select>

      @let result = state();
      @if (result.loading) {
        <p role="status">Cargando tratamientos...</p>
      } @else if (result.error) {
        <p role="alert">No se pudo cargar el historial de tratamientos.</p>
      } @else if (result.treatments.length === 0) {
        <p role="status">Sin tratamientos para mostrar.</p>
      } @else {
        <ul>
          @for (treatment of result.treatments; track treatment.id) {
            <li>
              <strong>{{ treatment.name }}</strong>
              <p>{{ treatment.instructions }}</p>
              <p>
                Inicio: {{ treatment.startDate.slice(0, 10) }}
                · Fin: {{ treatment.endDate?.slice(0, 10) ?? 'Sin fecha de fin' }}
                · {{ treatmentStatus(treatment.endDate) }}
              </p>
            </li>
          }
        </ul>
      }
    </section>
  `,
  styles: `
    section { margin-top: 1rem; }
    select { margin-inline-start: 0.5rem; font: inherit; }
    li { margin-block: 0.75rem; }
    li p { margin-block: 0.25rem; }
  `
})
export class PetTreatmentHistory {
  readonly petId = input.required<number>();

  private readonly http = inject(HttpClient);
  private readonly filter = signal<TreatmentFilter>('');

  readonly state = toSignal(
    combineLatest([toObservable(this.petId), toObservable(this.filter)]).pipe(
      switchMap(([petId, filter]) =>
        this.http.get<Treatment[]>(`${environment.apiUrl}/pets/${petId}/treatments`, {
          params: filter ? { estado: filter } : {}
        }).pipe(
          map((treatments): TreatmentHistoryState => ({
            loading: false,
            error: false,
            treatments
          })),
          catchError(() => of({ loading: false, error: true, treatments: [] })),
          startWith(loadingState)
        )
      )
    ),
    { initialValue: loadingState }
  );

  setFilter(value: string): void {
    if (value === '' || value === 'activo' || value === 'finalizado') {
      this.filter.set(value);
    }
  }

  treatmentStatus(endDate: string | null): string {
    if (!endDate) return 'Activo';

    const utcDate = /(?:Z|[+-]\d{2}:\d{2})$/i.test(endDate) ? endDate : `${endDate}Z`;
    return Date.parse(utcDate) < Date.now() ? 'Finalizado' : 'Activo';
  }
}

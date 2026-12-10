import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-pet-follow-ups',
  imports: [MatButtonModule, MatIconModule],
import { catchError, firstValueFrom, map, of, startWith, switchMap } from 'rxjs';

import { environment } from '../../../environments/environment';

interface PetFollowUp {
  id: number;
  followUpDate: string;
  reason: string;
}

interface PendingFollowUps {
  items: PetFollowUp[];
  loading: boolean;
  failed: boolean;
}

const loading: PendingFollowUps = { items: [], loading: true, failed: false };

@Component({
  selector: 'app-pet-follow-ups',
  imports: [FormsModule, MatButtonModule],
  template: `
    <section aria-labelledby="follow-ups-title">
      <h2 id="follow-ups-title" class="section-label">Controles y seguimientos</h2>

      <form class="fields" #form="ngForm" (ngSubmit)="save()">
        <label for="follow-up-date">Fecha de seguimiento</label>
        <input id="follow-up-date" name="followUpDate" type="date"
          [(ngModel)]="followUpDate" required />

        <label for="follow-up-reason">Motivo</label>
        <textarea id="follow-up-reason" name="reason" rows="3"
          [(ngModel)]="reason" maxlength="500" required></textarea>

        <button mat-flat-button type="submit"
          [disabled]="busy() || form.invalid || !reason.trim()">
          Guardar seguimiento
        </button>
      </form>

      @if (message(); as feedback) {
        <p role="status">{{ feedback }}</p>
      }

      <h3>Controles pendientes</h3>
      @let result = pending();
      @if (result.loading) {
        <p role="status">Cargando controles pendientes...</p>
      } @else if (result.failed) {
        <p role="alert">No se pudieron consultar los controles pendientes.</p>
        <button mat-button type="button" (click)="reload()">Reintentar</button>
      } @else if (result.items.length === 0) {
        <p>Sin controles pendientes.</p>
      } @else {
        <ul>
          @for (item of result.items; track item.id) {
            <li>
              <strong>{{ item.followUpDate }}</strong> · {{ item.reason }}
              <button mat-button type="button" [disabled]="busy()"
                (click)="complete(item.id)">
                Marcar como completado
              </button>
            </li>
          }
        </ul>
      }
    </section>
  `,
  styles: `
    h2, h3 { color: var(--vet-sea-ink); }
    .fields { display: grid; gap: 8px; max-width: 420px; }
    input, textarea { padding: 8px; border: 1px solid var(--vet-line); font: inherit; }
    button { justify-self: start; }
  `
})
export class PetFollowUps {
  readonly petId = input.required<number>();
  readonly patientName = input.required<string>();

  private readonly http = inject(HttpClient);
  private readonly revision = signal(0);
  private readonly request = computed(() => ({
    id: this.petId(),
    revision: this.revision()
  }));

  readonly busy = signal(false);
  private readonly feedback = signal<{ petId: number; text: string } | null>(null);
  readonly message = computed(() => {
    const feedback = this.feedback();
    return feedback?.petId === this.petId() ? feedback.text : '';
  });

  followUpDate = '';
  reason = '';

  readonly pending = toSignal(
    toObservable(this.request).pipe(
      switchMap(({ id }) => this.http.get<PetFollowUp[]>(this.url(id)).pipe(
        map((items): PendingFollowUps => ({ items, loading: false, failed: false })),
        catchError(() => of({ items: [], loading: false, failed: true })),
        startWith(loading)
      ))
    ),
    { initialValue: loading }
  );

  reload(): void {
    this.revision.update(value => value + 1);
  }

  async save(): Promise<void> {
    const reason = this.reason.trim();
    if (this.busy() || !this.followUpDate || !reason || reason.length > 500) return;

    const petId = this.petId();
    this.busy.set(true);
    this.feedback.set(null);
    try {
      await firstValueFrom(this.http.post(this.url(petId), {
        followUpDate: this.followUpDate,
        reason
      }));
      if (this.petId() === petId) {
        this.followUpDate = '';
        this.reason = '';
      }
      this.feedback.set({ petId, text: 'Seguimiento guardado.' });
      this.reload();
    } catch {
      this.feedback.set({ petId, text: 'No se pudo guardar el seguimiento.' });
    } finally {
      this.busy.set(false);
    }
  }

  async complete(id: number): Promise<void> {
    if (this.busy()) return;

    const petId = this.petId();
    this.busy.set(true);
    this.feedback.set(null);
    try {
      await firstValueFrom(this.http.patch(`${this.url(petId)}/${id}/status`, {
        status: 'completed'
      }));
      this.feedback.set({ petId, text: 'Seguimiento completado.' });
      this.reload();
    } catch {
      this.feedback.set({ petId, text: 'No se pudo completar el seguimiento.' });
    } finally {
      this.busy.set(false);
    }
  }

  private url(petId: number): string {
    return `${environment.apiUrl}/pets/${petId}/follow-ups`;
  }
}

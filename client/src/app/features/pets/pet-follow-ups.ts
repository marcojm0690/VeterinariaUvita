import { Component, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-pet-follow-ups',
  imports: [MatButtonModule],
  template: `
    <section aria-labelledby="follow-ups-title">
      <h2 id="follow-ups-title">Controles y seguimientos</h2>
      <p>Paciente: <strong>{{ patientName() }}</strong></p>

      <div class="fields">
        <label for="follow-up-date">Fecha de seguimiento</label>
        <input id="follow-up-date" type="date" required />

        <label for="follow-up-reason">Motivo</label>
        <textarea id="follow-up-reason" rows="3" required></textarea>

        <button mat-flat-button type="button" disabled>
          Guardar seguimiento
        </button>
      </div>

      <h3>Controles pendientes</h3>
      <p>La consulta de controles pendientes todavía no está disponible.</p>
    </section>
  `,
  styles: `
    h2,
    h3 {
      color: var(--vet-sea-ink);
    }

    .fields {
      display: grid;
      gap: 8px;
      max-width: 420px;
    }

    input,
    textarea {
      padding: 8px;
      border: 1px solid var(--vet-line);
      font: inherit;
    }

    button {
      justify-self: start;
    }
  `,
})
export class PetFollowUps {
  readonly patientName = input.required<string>();
}

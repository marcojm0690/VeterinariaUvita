import { Component, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-pet-follow-ups',
  imports: [MatButtonModule, MatIconModule],
  template: `
    <section aria-labelledby="follow-ups-title">
      <h2 id="follow-ups-title" class="section-label">Controles y seguimientos</h2>

      <div class="follow-card">
        <p class="patient-line">Paciente <strong>{{ patientName() }}</strong></p>

        <div class="fields">
          <div class="field">
            <label for="follow-up-date">Fecha de seguimiento</label>
            <input id="follow-up-date" type="date" required />
          </div>

          <div class="field wide">
            <label for="follow-up-reason">Motivo</label>
            <textarea id="follow-up-reason" rows="3" required></textarea>
          </div>

          <div class="form-actions wide">
            <button mat-flat-button type="button" disabled>
              <mat-icon>event_repeat</mat-icon>
              Guardar seguimiento
            </button>
          </div>
        </div>
      </div>

      <h3 class="sub-title">Controles pendientes</h3>
      <p class="empty">La consulta de controles pendientes todavía no está disponible.</p>
    </section>
  `,
  styles: `
    :host {
      display: block;
      color: var(--vet-ink);
    }

    .section-label {
      display: flex;
      align-items: center;
      gap: 14px;
      margin: 0 0 16px;
      font-family: inherit;
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--vet-muted);
    }
    .section-label::before {
      content: '';
      width: 8px;
      height: 8px;
      background: var(--vet-palm);
      opacity: 0.75;
      transform: rotate(45deg);
    }
    .section-label::after {
      content: '';
      flex: 1;
      border-top: 1.5px dotted var(--vet-line);
    }

    .follow-card {
      padding: 18px 20px 20px;
      background: #fcfaf4;
      border: 1px solid var(--vet-line);
      border-bottom: 3px solid var(--vet-line);
      outline: 1.5px dashed var(--vet-line);
      outline-offset: -6px;
    }

    .patient-line {
      margin: 0 0 14px;
      font-size: 0.9rem;
      color: var(--vet-muted);
    }
    .patient-line strong {
      margin-left: 6px;
      padding: 2px 10px;
      font-weight: 600;
      color: var(--vet-sea-ink);
      background: var(--vet-sand);
      border: 1px solid var(--vet-line);
    }

    .fields {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px 20px;
    }

    .field {
      min-width: 0;
    }
    .wide {
      grid-column: 1 / -1;
    }

    label {
      display: block;
      margin-bottom: 6px;
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: var(--vet-muted);
    }

    input,
    textarea {
      box-sizing: border-box;
      width: 100%;
      padding: 10px 12px;
      font: inherit;
      font-size: 0.95rem;
      color: var(--vet-ink);
      background: var(--vet-sand-light);
      border: 1px solid var(--vet-line);
      border-radius: 4px;
      outline: none;
      transition:
        border-color 0.15s ease,
        box-shadow 0.15s ease;
    }
    textarea {
      resize: vertical;
      min-height: 76px;
    }
    input:hover,
    textarea:hover {
      border-color: #bfae8a;
    }
    input:focus,
    textarea:focus {
      border-color: var(--vet-sea);
      box-shadow: 0 0 0 3px var(--vet-sea-pale);
    }

    .form-actions {
      display: flex;
      justify-content: flex-end;
    }

    .sub-title {
      margin: 24px 0 10px;
      font-family: Georgia, 'Iowan Old Style', 'Palatino Linotype', serif;
      font-size: 1.1rem;
      font-weight: 700;
      color: var(--vet-sea-ink);
    }

    .empty {
      margin: 0;
      padding: 18px 20px;
      font-size: 0.92rem;
      text-align: center;
      color: var(--vet-muted);
      background: #fcfaf4;
      border: 1px dashed var(--vet-line);
    }

    @media (max-width: 560px) {
      .fields {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class PetFollowUps {
  readonly patientName = input.required<string>();
}

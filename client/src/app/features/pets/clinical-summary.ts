import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectorRef,
  Component,
  computed,
  inject,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { switchMap, tap } from 'rxjs';

import { formatDate, toIsoDate } from '../../core/dates';
import { ClinicalSummary, Owner, Pet } from '../../core/models';
import { ClinicalSummaryService } from '../../core/services/clinical-summary.service';
import { OwnerService } from '../../core/services/owner.service';
import { PetService } from '../../core/services/pet.service';

interface Section {
  title: string;
  latest: string | null;
  items: { text: string; date: string }[];
}

function section(title: string, items: Section['items']): Section {
  const sorted = [...items].sort((a, b) => b.date.localeCompare(a.date));
  return { title, items: sorted, latest: sorted[0]?.date ?? null };
}

/** Nombre sugerido al guardar el PDF: identifica al paciente y la fecha. */
export function summaryFileName(pet: Pet, date: Date): string {
  const name = pet.name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `resumen-clinico-${name || 'paciente'}-${pet.id}-${toIsoDate(date)}`;
}

/** US-312: resumen clínico del expediente, en pantalla y exportable a PDF. */
@Component({
  selector: 'app-clinical-summary',
  imports: [MatButtonModule, MatIconModule, RouterLink],
  template: `
    <a mat-button class="no-print" [routerLink]="['/pets', id(), 'details']">
      <mat-icon>arrow_back</mat-icon>Volver a la mascota
    </a>
    <h1>Resumen clínico</h1>

    @if (status() === 'loading') {
      <p class="note">Cargando...</p>
    } @else if (status() === 'not-found') {
      <p class="note">No se encontró la mascota solicitada.</p>
    }

    @if (pet(); as p) {
      <section>
        <h2>Paciente y propietario</h2>
        <p>
          <strong>{{ p.name }}</strong> · {{ p.species }} · {{ p.breed || 'Raza sin registrar' }} ·
          Nacimiento: {{ p.birthDate ? format(p.birthDate) : 'sin registrar' }} · Peso:
          {{ p.weightKg ? p.weightKg + ' kg' : 'sin registrar' }}
        </p>
        <p>
          Propietario: {{ p.ownerName || 'Sin registrar' }}
          @if (owner(); as o) {
            · {{ o.phone || 'Sin teléfono' }} · {{ o.email }}
          }
        </p>
      </section>
    }

    @switch (status()) {
      @case ('unavailable') {
        <p class="note">El resumen clínico todavía no está disponible en el servidor.</p>
      }
      @case ('error') {
        <p class="note">No se pudo cargar el resumen. Intente de nuevo más tarde.</p>
      }
      @case ('empty') {
        <p class="note">Este paciente todavía no tiene expediente clínico.</p>
      }
      @case ('ready') {
        @for (s of sections(); track s.title) {
          <section>
            <h2>{{ s.title }}</h2>
            @if (s.latest) {
              <small>Dato más reciente: {{ format(s.latest) }}</small>
              <ul>
                @for (item of s.items; track $index) {
                  <li>{{ format(item.date) }}: {{ item.text }}</li>
                }
              </ul>
            } @else {
              <p class="note">Sin registros</p>
            }
          </section>
        }

        <div class="export no-print">
          <label>
            Responsable
            <input
              #responsibleInput
              [value]="responsible()"
              maxlength="150"
              (input)="responsible.set(responsibleInput.value)"
            />
          </label>
          <button
            mat-flat-button
            type="button"
            (click)="exportPdf()"
            [disabled]="!responsible().trim()"
          >
            <mat-icon>picture_as_pdf</mat-icon>Exportar PDF
          </button>
        </div>

        @if (generatedAt(); as when) {
          <p class="print-only">Generado el {{ when }} por {{ responsible().trim() }}.</p>
        }
      }
    }
  `,
  styles: `
    :host {
      display: block;
      max-width: 900px;
      color: var(--vet-ink);
      overflow-wrap: anywhere;
    }
    h1 {
      font-family: Georgia, serif;
      color: var(--vet-navy);
    }
    h2 {
      margin: 0 0 6px;
      font-size: 1.05rem;
      color: var(--vet-sea-ink);
    }
    section {
      padding: 14px 0;
      border-top: 1px dotted var(--vet-line);
      break-inside: avoid;
    }
    .note,
    small {
      color: var(--vet-muted);
    }
    .export {
      display: flex;
      gap: 12px;
      align-items: center;
      justify-content: flex-end;
      flex-wrap: wrap;
    }
    input {
      margin-left: 8px;
      padding: 8px;
      font: inherit;
      border: 1px solid var(--vet-line);
    }
    .print-only {
      display: none;
    }
    @media print {
      .print-only {
        display: block;
      }
    }
  `,
})
export class ClinicalSummaryPage implements OnInit {
  private readonly pets = inject(PetService);
  private readonly owners = inject(OwnerService);
  private readonly service = inject(ClinicalSummaryService);
  private readonly changes = inject(ChangeDetectorRef);

  // Llega desde la ruta /pets/:id/summary.
  readonly id = input.required<string>();

  protected readonly status = signal<
    'loading' | 'ready' | 'empty' | 'unavailable' | 'not-found' | 'error'
  >('loading');
  protected readonly pet = signal<Pet | null>(null);
  protected readonly owner = signal<Owner | null>(null);
  private readonly summary = signal<ClinicalSummary | null>(null);
  protected readonly responsible = signal('');
  protected readonly generatedAt = signal('');
  protected readonly format = formatDate;

  protected readonly sections = computed(() => {
    const s = this.summary();
    if (!s) return [];

    return [
      section(
        'Alergias',
        s.allergies.map((a) => ({
          date: a.date,
          text: a.notes ? `${a.description} (${a.notes})` : a.description,
        })),
      ),
      section(
        'Antecedentes',
        s.history.map((h) => ({ date: h.date, text: h.description })),
      ),
      section(
        'Vacunas',
        s.vaccines.map((v) => ({ date: v.date, text: v.name })),
      ),
      section(
        'Tratamientos activos',
        s.activeTreatments.map((t) => ({
          date: t.startDate,
          text: `${t.name}: ${t.instructions}`,
        })),
      ),
      section(
        'Últimas consultas',
        s.recentConsultations.map((c) => ({
          date: c.date,
          text: c.diagnosis,
        })),
      ),
    ];
  });

  ngOnInit(): void {
    const petId = Number(this.id());

    this.pets
      .getById(petId)
      .pipe(
        tap((pet) => {
          this.pet.set(pet);
          this.owners.getById(pet.ownerId).subscribe((owner) => this.owner.set(owner));
        }),
        switchMap(() => this.service.getByPet(petId)),
      )
      .subscribe({
        next: (summary) => {
          this.summary.set(summary);
          this.status.set(this.sections().some((s) => s.latest) ? 'ready' : 'empty');
        },
        error: (error: HttpErrorResponse) => {
          if (error.status !== 404) this.status.set('error');
          else this.status.set(this.pet() ? 'unavailable' : 'not-found');
        },
      });
  }

  // El navegador genera el PDF ("Guardar como PDF") y usa el título como nombre del archivo.
  protected exportPdf(): void {
    const pet = this.pet();
    if (!pet || !this.responsible().trim()) return;

    const now = new Date();
    this.generatedAt.set(now.toLocaleString('es-CR'));
    this.changes.detectChanges();

    const originalTitle = document.title;
    document.title = summaryFileName(pet, now);
    window.addEventListener('afterprint', () => (document.title = originalTitle), { once: true });
    window.print();
  }
}

import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { formatDate } from '../../core/dates';
import { Pet, TimelineEvent, TimelineEventType } from '../../core/models';
import { ClinicalTimelineService } from '../../core/services/clinical-timeline.service';
import { PetService } from '../../core/services/pet.service';

type Filter = 'all' | TimelineEventType;

const LABELS: Record<TimelineEventType, string> = {
  consultation: 'Consulta',
  evolution: 'Evolución',
  vaccination: 'Vacuna',
  treatment: 'Tratamiento',
  'vital-sign': 'Signos vitales',
};

const ICONS: Record<TimelineEventType, string> = {
  consultation: 'medical_services',
  evolution: 'trending_up',
  vaccination: 'vaccines',
  treatment: 'medication',
  'vital-sign': 'monitor_heart',
};

/** US-311: evolución cronológica del paciente (consultas, vacunas, tratamientos y más). */
@Component({
  selector: 'app-clinical-timeline',
  imports: [MatButtonModule, MatButtonToggleModule, MatIconModule, RouterLink],
  template: `
    <section class="card">
      <header class="header">
        <div class="badge" aria-hidden="true"><mat-icon>timeline</mat-icon></div>
        <div class="titles">
          <h1>Evolución cronológica</h1>
          <p class="subtitle">{{ pet()?.name ?? 'Historial del paciente' }}</p>
        </div>
      </header>

      <div class="body">
        @switch (status()) {
          @case ('loading') {
            <p class="message">Cargando historial...</p>
          }
          @case ('notFound') {
            <p class="message">No se encontró la mascota solicitada.</p>
          }
          @case ('error') {
            <p class="message">No se pudo cargar el historial. Intente de nuevo más tarde.</p>
          }
          @default {
            @if (incomplete()) {
              <p class="warning">
                Algunos registros todavía no están disponibles en el servidor, por lo que el
                historial puede estar incompleto.
              </p>
            }

            <mat-button-toggle-group
              class="filters"
              aria-label="Filtrar por tipo de registro"
              [value]="filter()"
              (change)="filter.set($event.value)"
            >
              @for (f of filters; track f.value) {
                <mat-button-toggle [value]="f.value">{{ f.label }}</mat-button-toggle>
              }
            </mat-button-toggle-group>

            <ol class="timeline">
              @for (e of visible(); track e.id) {
                <li class="item" [attr.data-type]="e.type">
                  <span class="dot"><mat-icon>{{ icon(e.type) }}</mat-icon></span>
                  <div class="content">
                    <div class="meta">
                      <span class="chip">{{ label(e.type) }}</span>
                      <time>{{ format(e.date) }}</time>
                    </div>
                    <h3>{{ e.title }}</h3>
                    @if (e.description) {
                      <p>{{ e.description }}</p>
                    }
                  </div>
                </li>
              } @empty {
                <li class="message">No hay registros para mostrar.</li>
              }
            </ol>
          }
        }

        <div class="actions">
          <a mat-button [routerLink]="['/pets', id(), 'details']">
            <mat-icon>arrow_back</mat-icon>Volver a la mascota
          </a>
        </div>
      </div>
    </section>
  `,
  styles: `
    :host {
      --vet-sand-light: #f8f4ea;
      --vet-sand: #ecdfc4;
      --vet-line: #d9cdb2;
      --vet-sea: #0e7490;
      --vet-sea-deep: #0b5d77;
      --vet-sea-ink: #0b4f63;
      --vet-sea-pale: #c5e0e8;
      --vet-navy: #12384a;
      --vet-ink: #1d3b47;
      --vet-muted: #44606b;
      --vet-palm: #3f7a4a;
      display: block;
      --mat-sys-primary: var(--vet-sea);
      --mat-sys-on-primary: #ffffff;
      --mat-sys-on-surface: var(--vet-ink);
      --mat-sys-on-surface-variant: var(--vet-muted);
      --mat-sys-corner-full: 6px;
    }
    .card {
      background: var(--vet-sand-light);
      border: 1px solid var(--vet-line);
    }
    .header {
      display: flex;
      align-items: center;
      gap: 18px;
      padding: 24px 40px;
      background: var(--vet-sand);
      border-bottom: 3px solid var(--vet-sea);
    }
    .badge {
      display: grid;
      place-items: center;
      flex: none;
      width: 54px;
      height: 54px;
      border-radius: 50%;
      background: var(--vet-sea-pale);
      color: var(--vet-sea-deep);
    }
    h1 {
      margin: 0;
      font-family: Georgia, 'Iowan Old Style', 'Palatino Linotype', serif;
      font-size: 1.9rem;
      font-weight: 700;
      color: var(--vet-navy);
    }
    .subtitle {
      margin: 4px 0 0;
      font-size: 0.92rem;
      color: var(--vet-muted);
    }
    .body {
      display: flex;
      flex-direction: column;
      gap: 24px;
      padding: 28px 40px 32px;
    }
    .message {
      margin: 0;
      padding: 24px 0;
      text-align: center;
      color: var(--vet-muted);
    }
    .warning {
      margin: 0;
      padding: 10px 14px;
      font-size: 0.9rem;
      color: var(--vet-sea-ink);
      background: var(--vet-sea-pale);
      border-radius: 6px;
    }
    .filters {
      align-self: flex-start;
      flex-wrap: wrap;
    }
    .timeline {
      margin: 0;
      padding: 0 0 0 28px;
      list-style: none;
      border-left: 2px solid var(--vet-line);
    }
    .item {
      position: relative;
      padding: 0 0 24px 28px;
      --accent: var(--vet-sea);
    }
    .item[data-type='evolution'] {
      --accent: var(--vet-navy);
    }
    .item[data-type='vaccination'] {
      --accent: var(--vet-palm);
    }
    .item[data-type='treatment'] {
      --accent: #9a6b1f;
    }
    .item[data-type='vital-sign'] {
      --accent: #6b5b95;
    }
    .dot {
      position: absolute;
      left: -43px;
      top: 0;
      display: grid;
      place-items: center;
      width: 30px;
      height: 30px;
      border-radius: 50%;
      color: #fff;
      background: var(--accent);
      border: 3px solid var(--vet-sand-light);
    }
    .dot mat-icon {
      width: 16px;
      height: 16px;
      font-size: 16px;
      line-height: 16px;
    }
    .meta {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 0.85rem;
      color: var(--vet-muted);
    }
    .chip {
      padding: 2px 10px;
      font-size: 0.78rem;
      font-weight: 600;
      color: var(--accent);
      background: var(--vet-sand);
      border: 1px solid var(--vet-line);
      border-radius: 999px;
    }
    h3 {
      margin: 6px 0 2px;
      font-size: 1.05rem;
      color: var(--vet-navy);
    }
    .content p {
      margin: 0;
      white-space: pre-line;
      overflow-wrap: anywhere;
      color: var(--vet-ink);
    }
    .actions {
      display: flex;
      justify-content: flex-end;
    }
    .actions a {
      color: var(--vet-muted);
    }
    @media (max-width: 560px) {
      .header,
      .body {
        padding-left: 22px;
        padding-right: 22px;
      }
      h1 {
        font-size: 1.5rem;
      }
    }
  `,
})
export class ClinicalTimelinePage implements OnInit {
  private readonly petService = inject(PetService);
  private readonly timeline = inject(ClinicalTimelineService);

  // El ID de la mascota llega desde la ruta (/pets/:id/timeline).
  readonly id = input<string>();

  protected readonly pet = signal<Pet | null>(null);
  protected readonly status = signal<'loading' | 'ready' | 'notFound' | 'error'>('loading');
  protected readonly incomplete = signal(false);
  protected readonly filter = signal<Filter>('all');
  private readonly events = signal<TimelineEvent[]>([]);

  protected readonly filters: { value: Filter; label: string }[] = [
    { value: 'all', label: 'Todo' },
    ...(Object.keys(LABELS) as TimelineEventType[]).map((value) => ({
      value,
      label: LABELS[value],
    })),
  ];

  protected readonly visible = computed(() => {
    const selected = this.filter();
    return selected === 'all' ? this.events() : this.events().filter((e) => e.type === selected);
  });

  protected readonly format = formatDate;
  protected label(type: TimelineEventType): string {
    return LABELS[type];
  }
  protected icon(type: TimelineEventType): string {
    return ICONS[type];
  }

  ngOnInit(): void {
    const petId = Number(this.id());
    if (!petId) {
      this.status.set('notFound');
      return;
    }

    this.petService.getById(petId).subscribe({
      next: (mascota) => {
        this.pet.set(mascota);
        this.timeline.getByPet(petId).subscribe({
          next: ({ events, incomplete }) => {
            this.events.set(events);
            this.incomplete.set(incomplete);
            this.status.set('ready');
          },
          error: () => this.status.set('error'),
        });
      },
      error: () => this.status.set('notFound'),
    });
  }
}

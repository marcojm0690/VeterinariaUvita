import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, forkJoin, map, Observable, of } from 'rxjs';

import { environment } from '../../../environments/environment';
import { formatDate } from '../dates';
import { HANDLES_NOT_FOUND } from '../error.interceptor';
import { TimelineEvent, Treatment, Vaccination, VitalSign } from '../models';
import { ClinicalEvolutionService } from './clinical-evolution.service';
import { MedicalRecordService } from './medical-record.service';

export interface TimelineResult {
  events: TimelineEvent[];
  /** true cuando alguna fuente no respondió y la línea de tiempo quedó incompleta. */
  incomplete: boolean;
}

/**
 * US-311. Reúne consultas, evoluciones, vacunas, tratamientos y signos vitales de una mascota.
 * Cuando exista un endpoint único de línea de tiempo (#273), solo hay que reemplazar el
 * contenido de getByPet(): el componente no cambia.
 */
@Injectable({ providedIn: 'root' })
export class ClinicalTimelineService {
  private readonly http = inject(HttpClient);
  private readonly records = inject(MedicalRecordService);
  private readonly evolutions = inject(ClinicalEvolutionService);

  getByPet(petId: number): Observable<TimelineResult> {
    return forkJoin({
      // Las consultas son la base del historial: si fallan, se muestra el error.
      consultations: this.records.getByPet(petId),
      // El resto es opcional: si una API aún no está disponible, se omite esa fuente.
      evolutions: this.optional(this.evolutions.getByPet(petId)),
      vaccinations: this.optional(this.list<Vaccination>(petId, 'vaccinations')),
      treatments: this.optional(this.list<Treatment>(petId, 'treatments')),
      vitalSigns: this.optional(this.list<VitalSign>(petId, 'vital-signs')),
    }).pipe(
      map((r) => {
        const incomplete = [r.evolutions, r.vaccinations, r.treatments, r.vitalSigns].some(
          (source) => source === null,
        );

        const events: TimelineEvent[] = [
          ...r.consultations.map((c) => ({
            id: `consultation-${c.id}`,
            type: 'consultation' as const,
            date: c.date,
            title: `Consulta: ${c.diagnosis}`,
            description: c.notes || c.treatment || null,
          })),
          ...(r.evolutions ?? []).map((e) => ({
            id: `evolution-${e.id}`,
            type: 'evolution' as const,
            date: e.date,
            title: `Evolución clínica · ${e.responsible}`,
            description: e.description,
          })),
          ...(r.vaccinations ?? []).map((v) => ({
            id: `vaccination-${v.id}`,
            type: 'vaccination' as const,
            date: v.applicationDate,
            title: `Vacuna: ${v.vaccineName}`,
            description: this.join([
              v.lotNumber ? `Lote ${v.lotNumber}` : null,
              v.nextDoseDate ? `Próxima dosis: ${formatDate(v.nextDoseDate)}` : null,
              v.notes,
            ]),
          })),
          ...(r.treatments ?? []).map((t) => ({
            id: `treatment-${t.id}`,
            type: 'treatment' as const,
            date: t.startDate,
            title: `Tratamiento: ${t.name}`,
            description: this.join([
              t.instructions,
              t.endDate ? `Hasta ${formatDate(t.endDate)}` : 'En curso',
            ]),
          })),
          ...(r.vitalSigns ?? []).map((s) => ({
            id: `vital-sign-${s.id}`,
            type: 'vital-sign' as const,
            date: s.date,
            title: 'Signos vitales',
            description: this.join([
              `Peso ${s.weightKg} kg`,
              `Temp. ${s.temperatureC} °C`,
              `FC ${s.heartRate} lpm`,
              `FR ${s.respiratoryRate} rpm`,
              s.notes,
            ]),
          })),
        ];

        // De lo más reciente a lo más antiguo.
        events.sort(
          (a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0) || b.id.localeCompare(a.id),
        );

        return { events, incomplete };
      }),
    );
  }

  private list<T>(petId: number, path: string): Observable<T[]> {
    return this.http.get<T[]>(`${environment.apiUrl}/pets/${petId}/${path}`, {
      context: new HttpContext().set(HANDLES_NOT_FOUND, true),
    });
  }

  private optional<T>(source: Observable<T[]>): Observable<T[] | null> {
    return source.pipe(catchError(() => of(null)));
  }

  private join(parts: (string | null | undefined)[]): string | null {
    const text = parts.filter((p): p is string => !!p && p.trim() !== '').join(' · ');
    return text || null;
  }
}

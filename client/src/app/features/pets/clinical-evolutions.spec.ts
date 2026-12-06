import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';

import { environment } from '../../../environments/environment';
import { toIsoDate } from '../../core/dates';
import { errorInterceptor } from '../../core/error.interceptor';
import { ClinicalEvolution, MedicalRecord } from '../../core/models';
import { ClinicalEvolutions } from './clinical-evolutions';

const EVOLUTIONS_URL = `${environment.apiUrl}/pets/7/evolutions`;
const RECORDS_URL = `${environment.apiUrl}/pets/7/medical-records`;

const record: MedicalRecord = { id: 3, date: '2026-11-02T00:00:00', diagnosis: 'Otitis', petId: 7 };

function evolution(id: number, date: string, description: string): ClinicalEvolution {
  return { id, date, description, responsible: 'Dra. Mora', medicalRecordId: 3, petId: 7 };
}

describe('ClinicalEvolutions (US-301)', () => {
  let fixture: ComponentFixture<ClinicalEvolutions>;
  let http: HttpTestingController;
  let toast: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    toast = vi.spyOn(TestBed.inject(MatSnackBar), 'open').mockImplementation(() => null as never);
    fixture = TestBed.createComponent(ClinicalEvolutions);
    fixture.componentRef.setInput('petId', 7);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  const element = () => fixture.nativeElement as HTMLElement;
  const text = () => element().textContent!.replace(/\s+/g, ' ');
  // El formulario es protected: la prueba lo llena directamente.
  const form = () => (fixture.componentInstance as any).form;

  async function load(evolutions: ClinicalEvolution[] = [], records: MedicalRecord[] = [record]) {
    http.expectOne(RECORDS_URL).flush(records);
    http.expectOne(EVOLUTIONS_URL).flush(evolutions);
    await fixture.whenStable();
  }

  async function submit() {
    element().querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  it('lists previous evolutions from newest to oldest with their consultation', async () => {
    await load([
      evolution(1, '2026-11-03T00:00:00', 'Primera revisión'),
      evolution(2, '2026-11-20T00:00:00', 'Mejoría notable'),
    ]);

    const items = [...element().querySelectorAll('li')].map((li) => li.textContent);
    expect(items[0]).toContain('Mejoría notable');
    expect(items[1]).toContain('Primera revisión');
    expect(items[0]).toContain('Dra. Mora');
    expect(items[0]).toContain('Otitis');
  });

  it('says so when there are no evolutions yet', async () => {
    await load();
    expect(text()).toContain('Aún no hay evoluciones registradas.');
  });

  it('does not offer the form when the pet has no consultations', async () => {
    await load([], []);
    expect(element().querySelector('form')).toBeNull();
    expect(text()).toContain('no tiene consultas registradas');
  });

  it('explains a missing API without showing an error toast', async () => {
    http.expectOne(RECORDS_URL).flush([record]);
    http.expectOne(EVOLUTIONS_URL).flush(null, { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();

    expect(text()).toContain('todavía no está disponible');
    expect(element().querySelector('form')).toBeNull();
    expect(toast).not.toHaveBeenCalled();
  });

  it('reports a server error', async () => {
    http.expectOne(RECORDS_URL).flush([record]);
    http.expectOne(EVOLUTIONS_URL).flush(null, { status: 500, statusText: 'Error' });
    await fixture.whenStable();

    expect(text()).toContain('No se pudieron cargar las evoluciones');
    expect(toast).toHaveBeenCalled();
  });

  it.each([
    ['no consultation', { medicalRecordId: 0 }],
    ['blank description', { description: '   ' }],
    ['blank responsible', { responsible: ' ' }],
    ['no date', { date: '' }],
    ['future date', { date: '2999-01-01' }],
  ])('does not save with %s', async (_, invalid) => {
    await load();
    form().patchValue({ medicalRecordId: 3, responsible: 'Dra. Mora', description: 'ok' });
    form().patchValue(invalid);

    await submit();

    http.expectNone(EVOLUTIONS_URL);
  });

  it('saves a trimmed record, adds it to the list and keeps the responsible person', async () => {
    await load();
    form().patchValue({
      medicalRecordId: 3,
      responsible: ' Dra. Mora ',
      description: ' Come mejor ',
    });

    await submit();
    await submit(); // un segundo clic mientras guarda no debe duplicar

    const request = http.expectOne(EVOLUTIONS_URL);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      medicalRecordId: 3,
      date: toIsoDate(new Date()),
      responsible: 'Dra. Mora',
      description: 'Come mejor',
    });

    request.flush(evolution(9, '2026-12-04T00:00:00', 'Come mejor'));
    await fixture.whenStable();

    expect(element().querySelector('li')!.textContent).toContain('Come mejor');
    expect(form().value.description).toBe('');
    expect(form().value.responsible).toBe(' Dra. Mora ');
    expect(toast).toHaveBeenCalledWith('Evolución registrada.', 'Cerrar', { duration: 4000 });
  });

  it('keeps what was typed when saving fails', async () => {
    await load();
    form().patchValue({ medicalRecordId: 3, responsible: 'Dra. Mora', description: 'Texto largo' });
    await submit();

    http.expectOne(EVOLUTIONS_URL).flush('Falló', { status: 400, statusText: 'Bad Request' });
    await fixture.whenStable();

    expect(form().value.description).toBe('Texto largo');
    expect(element().querySelector<HTMLButtonElement>('button[type=submit]')!.disabled).toBe(false);
  });
});

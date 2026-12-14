import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';

import { environment } from '../../../environments/environment';
import { toIsoDate } from '../../core/dates';
import { errorInterceptor } from '../../core/error.interceptor';
import { MedicalRecord, Treatment } from '../../core/models';
import { TratamientosMedicamentosComponent } from './tratamientos-medicamentos.component';

const TREATMENTS_URL = `${environment.apiUrl}/pets/7/treatments`;
const RECORDS_URL = `${environment.apiUrl}/pets/7/medical-records`;
const NEW_RECORD_URL = `${environment.apiUrl}/medical-records`;

const record: MedicalRecord = { id: 3, date: '2026-11-02T00:00:00', diagnosis: 'Otitis', petId: 7 };

const treatment: Treatment = {
  id: 1,
  name: 'Amoxicilina',
  instructions: 'Cada 12 horas',
  startDate: '2026-11-02T00:00:00',
  endDate: null,
  petId: 7,
  medicalRecordId: 3,
};

describe('TratamientosMedicamentos (US-305)', () => {
  let fixture: ComponentFixture<TratamientosMedicamentosComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    vi.spyOn(TestBed.inject(MatSnackBar), 'open').mockImplementation(() => null as never);
    fixture = TestBed.createComponent(TratamientosMedicamentosComponent);
    fixture.componentRef.setInput('petId', 7);
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  const element = () => fixture.nativeElement as HTMLElement;
  const text = () => element().textContent!.replace(/\s+/g, ' ');
  // El formulario es protected: la prueba lo llena directamente.
  const form = () => (fixture.componentInstance as any).form;

  async function load(treatments: Treatment[] = [], records: MedicalRecord[] = [record]) {
    http.expectOne(RECORDS_URL).flush(records);
    http.expectOne(TREATMENTS_URL).flush(treatments);
    await fixture.whenStable();
  }

  async function submit() {
    element().querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  it('lists the treatments returned by the API', async () => {
    await load([treatment]);

    expect(text()).toContain('Amoxicilina');
    expect(text()).toContain('Cada 12 horas');
  });

  it('registers a treatment for an existing consultation', async () => {
    await load();
    form().patchValue({
      medicalRecordId: 3,
      name: ' Amoxicilina ',
      instructions: 'Cada 12 horas',
      startDate: '2026-11-02',
      endDate: '2026-11-09',
    });
    await submit();

    const request = http.expectOne({ method: 'POST', url: TREATMENTS_URL });
    expect(request.request.body).toEqual({
      medicalRecordId: 3,
      name: 'Amoxicilina',
      instructions: 'Cada 12 horas',
      startDate: '2026-11-02',
      endDate: '2026-11-09T23:59:59',
    });
    request.flush(treatment);
    await fixture.whenStable();

    expect(element().querySelectorAll('li strong').length).toBe(1);
  });

  it('creates the consultation first and does not duplicate it on retry', async () => {
    await load([], []);
    form().patchValue({ diagnosis: 'Otitis', name: 'Gotas', instructions: 'Dos veces al día' });
    await submit();

    const consultation = http.expectOne({ method: 'POST', url: NEW_RECORD_URL });
    expect(consultation.request.body).toEqual({
      petId: 7,
      date: toIsoDate(new Date()),
      diagnosis: 'Otitis',
    });
    consultation.flush(record);
    http
      .expectOne({ method: 'POST', url: TREATMENTS_URL })
      .flush('Fallo', { status: 500, statusText: 'Error' });
    await fixture.whenStable();

    await submit();

    const retry = http.expectOne({ method: 'POST', url: TREATMENTS_URL });
    expect(retry.request.body.medicalRecordId).toBe(3);
    retry.flush(treatment);
  });

  it('does not send an incomplete form or an end date before the start', async () => {
    await load();
    await submit();

    form().patchValue({
      medicalRecordId: 3,
      name: 'Gotas',
      instructions: 'Dos veces al día',
      startDate: '2026-11-09',
      endDate: '2026-11-02',
    });
    await submit();

    http.expectNone({ method: 'POST', url: TREATMENTS_URL });
  });

  it('reloads when the selected pet changes', async () => {
    await load([treatment]);
    fixture.componentRef.setInput('petId', 8);
    await fixture.whenStable();

    http.expectOne(`${environment.apiUrl}/pets/8/medical-records`).flush([]);
    http.expectOne(`${environment.apiUrl}/pets/8/treatments`).flush([]);
    await fixture.whenStable();

    expect(text()).toContain('Sin tratamientos registrados.');
  });
});

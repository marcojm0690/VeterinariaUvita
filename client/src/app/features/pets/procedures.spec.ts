import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';

import { environment } from '../../../environments/environment';
import { toIsoDate } from '../../core/dates';
import { errorInterceptor } from '../../core/error.interceptor';
import { Procedure, Veterinarian } from '../../core/models';
import { Procedures } from './procedures';

const PROCEDURES_URL = `${environment.apiUrl}/pets/7/procedures`;
const VETS_URL = `${environment.apiUrl}/veterinarians`;

const vet: Veterinarian = {
  id: 2,
  firstName: 'Ana',
  lastName: 'Mora',
  licenseNumber: 'MV-100',
  email: 'ana@uvita.cr',
};

function procedure(id: number, date: string, name: string, notes?: string): Procedure {
  return { id, petId: 7, veterinarianId: 2, type: 'Surgery', name, date, notes };
}

describe('Procedures (US-307)', () => {
  let fixture: ComponentFixture<Procedures>;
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
    fixture = TestBed.createComponent(Procedures);
    fixture.componentRef.setInput('petId', 7);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  const element = () => fixture.nativeElement as HTMLElement;
  const text = () => element().textContent!.replace(/\s+/g, ' ');
  // El formulario es protected: la prueba lo llena directamente.
  const form = () => (fixture.componentInstance as any).form;

  async function load(procedures: Procedure[] = [], vets: Veterinarian[] = [vet]) {
    http.expectOne(VETS_URL).flush(vets);
    http.expectOne(PROCEDURES_URL).flush(procedures);
    await fixture.whenStable();
  }

  async function submit() {
    element().querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  const valid = { type: 'Surgery', name: 'Esterilización', veterinarianId: 2 };

  it('lists procedures from newest to oldest with type, notes and veterinarian', async () => {
    await load([
      procedure(1, '2026-10-03T00:00:00', 'Extracción de pieza'),
      procedure(2, '2026-11-20T00:00:00', 'Esterilización', 'Sin complicaciones'),
    ]);

    const items = [...element().querySelectorAll('li')].map((li) => li.textContent);
    expect(items[0]).toContain('Esterilización');
    expect(items[0]).toContain('Sin complicaciones');
    expect(items[0]).toContain('Cirugía');
    expect(items[0]).toContain('Ana Mora');
    expect(items[1]).toContain('Extracción de pieza');
  });

  it('says so when there are no procedures yet', async () => {
    await load();
    expect(text()).toContain('Aún no hay procedimientos registrados.');
  });

  it('does not offer the form when there are no veterinarians', async () => {
    await load([], []);
    expect(element().querySelector('form')).toBeNull();
    expect(text()).toContain('No hay veterinarios registrados');
  });

  it('explains a missing API without showing an error toast', async () => {
    http.expectOne(VETS_URL).flush([vet]);
    http.expectOne(PROCEDURES_URL).flush(null, { status: 404, statusText: 'Not Found' });
    await fixture.whenStable();

    expect(text()).toContain('todavía no está disponible');
    expect(element().querySelector('form')).toBeNull();
    expect(toast).not.toHaveBeenCalled();
  });

  it('reports a server error', async () => {
    http.expectOne(VETS_URL).flush([vet]);
    http.expectOne(PROCEDURES_URL).flush(null, { status: 500, statusText: 'Error' });
    await fixture.whenStable();

    expect(text()).toContain('No se pudieron cargar los procedimientos');
    expect(toast).toHaveBeenCalled();
  });

  it.each([
    ['no type', { type: '' }],
    ['blank name', { name: '   ' }],
    ['no veterinarian', { veterinarianId: 0 }],
    ['no date', { date: '' }],
    ['future date', { date: '2999-01-01' }],
  ])('does not save with %s', async (_, invalid) => {
    await load();
    form().patchValue(valid);
    form().patchValue(invalid);

    await submit();

    http.expectNone(PROCEDURES_URL);
  });

  it('saves a trimmed record, adds it to the list and keeps the veterinarian', async () => {
    await load();
    form().patchValue({ ...valid, name: ' Esterilización ', notes: ' Sin complicaciones ' });

    await submit();
    await submit(); // un segundo clic mientras guarda no debe duplicar

    const request = http.expectOne(PROCEDURES_URL);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      type: 'Surgery',
      name: 'Esterilización',
      date: toIsoDate(new Date()),
      veterinarianId: 2,
      notes: 'Sin complicaciones',
    });

    request.flush(procedure(9, '2026-12-04T00:00:00', 'Esterilización', 'Sin complicaciones'));
    await fixture.whenStable();

    expect(element().querySelector('li')!.textContent).toContain('Esterilización');
    expect(form().value.name).toBe('');
    expect(form().value.veterinarianId).toBe(2);
    expect(toast).toHaveBeenCalledWith('Procedimiento registrado.', 'Cerrar', { duration: 4000 });
  });

  it('sends null notes when they are left blank', async () => {
    await load();
    form().patchValue({ ...valid, notes: '  ' });
    await submit();

    const request = http.expectOne(PROCEDURES_URL);
    expect(request.request.body.notes).toBeNull();
    request.flush(procedure(10, '2026-12-04T00:00:00', 'Esterilización'));
    await fixture.whenStable();
  });

  it('keeps what was typed when saving fails', async () => {
    await load();
    form().patchValue({ ...valid, notes: 'Texto largo' });
    await submit();

    http.expectOne(PROCEDURES_URL).flush('Falló', { status: 400, statusText: 'Bad Request' });
    await fixture.whenStable();

    expect(form().value.notes).toBe('Texto largo');
    expect(element().querySelector<HTMLButtonElement>('button[type=submit]')!.disabled).toBe(false);
  });
});

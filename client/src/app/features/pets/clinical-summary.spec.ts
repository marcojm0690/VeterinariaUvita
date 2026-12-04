import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { provideRouter } from '@angular/router';

import { environment } from '../../../environments/environment';
import { errorInterceptor } from '../../core/error.interceptor';
import { ClinicalSummary, Pet } from '../../core/models';
import { ClinicalSummaryPage, summaryFileName } from './clinical-summary';

const PET_URL = `${environment.apiUrl}/pets/7`;
const OWNER_URL = `${environment.apiUrl}/owners/2`;
const SUMMARY_URL = `${environment.apiUrl}/pets/7/clinical-summary`;
const NOT_FOUND = { status: 404, statusText: 'Not Found' };

const pet: Pet = { id: 7, name: 'Ñandú José', species: 'Perro', ownerId: 2, ownerName: 'Ana Mora' };
const emptySummary: ClinicalSummary = {
  allergies: [],
  history: [],
  vaccines: [],
  activeTreatments: [],
  recentConsultations: [],
};
const summary: ClinicalSummary = {
  ...emptySummary,
  allergies: [{ description: 'Penicilina', notes: 'grave', date: '2026-01-10' }],
  vaccines: [
    { name: 'Rabia', date: '2026-02-01' },
    { name: 'Parvovirus', date: '2026-09-15' },
  ],
};

describe('ClinicalSummaryPage (US-312)', () => {
  let fixture: ComponentFixture<ClinicalSummaryPage>;
  let http: HttpTestingController;
  let toast: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    toast = vi.spyOn(TestBed.inject(MatSnackBar), 'open').mockImplementation(() => null as never);
    fixture = TestBed.createComponent(ClinicalSummaryPage);
    fixture.componentRef.setInput('id', '7');
    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
  });

  const element = () => fixture.nativeElement as HTMLElement;
  const text = () => element().textContent!.replace(/\s+/g, ' ');

  async function load(body: ClinicalSummary | null) {
    http.expectOne(PET_URL).flush(pet);
    http.expectOne(OWNER_URL).flush({ id: 2, phone: '8888-0000', email: 'ana@example.com' });
    const request = http.expectOne(SUMMARY_URL);
    if (body) request.flush(body);
    else request.flush(null, NOT_FOUND);
    await fixture.whenStable();
  }

  it('shows pet, owner and each section with its most recent date', async () => {
    await load(summary);

    expect(text()).toContain('Ñandú José');
    expect(text()).toContain('8888-0000');
    expect(text()).toContain('Penicilina (grave)');
    const vaccines = [...element().querySelectorAll('section')].find((s) =>
      s.textContent!.includes('Vacunas'),
    )!;
    expect(vaccines.querySelector('small')!.textContent).toMatch(/15 de sep?tiembre de 2026/);
    expect(vaccines.querySelector('li')!.textContent).toContain('Parvovirus');
    // Antecedentes, tratamientos y consultas vienen vacíos.
    expect(text().match(/Sin registros/g)).toHaveLength(3);
  });

  it('says so when the pet has no clinical record', async () => {
    await load(emptySummary);
    expect(text()).toContain('todavía no tiene expediente clínico');
    expect(text()).not.toContain('Exportar PDF');
  });

  it('explains a missing API, keeps the pet data and shows no toast', async () => {
    await load(null);

    expect(text()).toContain('Ñandú José');
    expect(text()).toContain('todavía no está disponible');
    expect(toast).not.toHaveBeenCalled();
  });

  it('reports a pet that does not exist', async () => {
    http.expectOne(PET_URL).flush(null, NOT_FOUND);
    await fixture.whenStable();

    expect(text()).toContain('No se encontró la mascota');
  });

  it('exports to PDF only with a responsible person, naming pet and date', async () => {
    let titleWhilePrinting = '';
    let pageWhilePrinting = '';
    window.print = vi.fn(() => {
      titleWhilePrinting = document.title;
      pageWhilePrinting = text();
    });
    document.title = 'Veterinaria Uvita';
    await load(summary);
    const button = [...element().querySelectorAll('button')].find((b) =>
      b.textContent!.includes('Exportar PDF'),
    )!;
    expect(button.disabled).toBe(true);

    const input = element().querySelector('input')!;
    input.value = 'Dr. Rojas';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(button.disabled).toBe(false);
    button.click();

    expect(window.print).toHaveBeenCalledOnce();
    expect(titleWhilePrinting).toMatch(/^resumen-clinico-nandu-jose-7-\d{4}-\d{2}-\d{2}$/);
    expect(pageWhilePrinting).toMatch(/Generado el .+ por Dr\. Rojas\./);

    window.dispatchEvent(new Event('afterprint'));
    expect(document.title).toBe('Veterinaria Uvita');
  });
});

it('builds a safe file name even when the pet name has no letters', () => {
  expect(summaryFileName({ ...pet, name: '///' }, new Date(2026, 0, 5))).toBe(
    'resumen-clinico-paciente-7-2026-01-05',
  );
});

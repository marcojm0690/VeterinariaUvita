import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { environment } from '../../../environments/environment';
import { DocumentDto } from '../../core/services/documents.service';
import { PetDocuments } from './pet-documents';

const LIST_URL = `${environment.apiUrl}/pets/7/documents`;
const SERVER_ERROR = { status: 500, statusText: 'Server Error' };

const stored: DocumentDto = {
  id: 3,
  type: 'Exam',
  fileName: 'hemograma.pdf',
  contentType: 'application/pdf',
  sizeBytes: 2048,
  uploadedAt: '2026-12-01T10:00:00Z',
  petId: 7,
};

// Nunca se llama a detectChanges() después de la primera vez: la app no usa zone.js, así que
// la pantalla tiene que actualizarse sola cuando llega la respuesta, igual que en el navegador.
describe('PetDocuments (US-308)', () => {
  let fixture: ComponentFixture<PetDocuments>;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(PetDocuments);
    fixture.componentRef.setInput('petId', 7);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  const element = () => fixture.nativeElement as HTMLElement;
  const text = () => element().textContent!.replace(/\s+/g, ' ');
  const uploadButton = () => element().querySelector<HTMLButtonElement>('.upload-card button')!;

  async function chooseFile() {
    const input = element().querySelector<HTMLInputElement>('input[type="file"]')!;
    const file = new File(['%PDF-1.4'], 'hemograma.pdf', { type: 'application/pdf' });
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    input.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  }

  it('shows the documents once the list arrives', async () => {
    http.expectOne(LIST_URL).flush([stored]);
    await fixture.whenStable();

    expect(text()).not.toContain('Cargando documentos');
    expect(text()).toContain('hemograma.pdf');
  });

  it('stops saying it is uploading once the upload finishes', async () => {
    http.expectOne(LIST_URL).flush([]);
    await chooseFile();
    uploadButton().click();
    await fixture.whenStable();
    expect(uploadButton().textContent).toContain('Subiendo');

    http.expectOne({ method: 'POST', url: LIST_URL }).flush(stored);
    await fixture.whenStable();

    expect(uploadButton().textContent).toContain('Subir documento');
    expect(text()).toContain('Documento adjuntado correctamente.');
    http.expectOne(LIST_URL).flush([stored]);
    await fixture.whenStable();
    expect(text()).toContain('hemograma.pdf');
  });

  it('reports a failed upload', async () => {
    http.expectOne(LIST_URL).flush([]);
    await chooseFile();
    uploadButton().click();
    await fixture.whenStable();

    http.expectOne({ method: 'POST', url: LIST_URL }).flush(null, SERVER_ERROR);
    await fixture.whenStable();

    expect(uploadButton().textContent).toContain('Subir documento');
    expect(text()).toContain('No se pudo subir el documento.');
  });

  it('reports a failed download', async () => {
    http.expectOne(LIST_URL).flush([stored]);
    await fixture.whenStable();
    element().querySelector<HTMLButtonElement>('.document-item button')!.click();

    http
      .expectOne(`${environment.apiUrl}/documents/3/content`)
      .flush(new Blob(), SERVER_ERROR);
    await fixture.whenStable();

    expect(text()).toContain('No fue posible descargar el archivo.');
  });
});

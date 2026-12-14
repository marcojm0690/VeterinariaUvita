
import { CommonModule } from '@angular/common';
import { Component, Input, OnChanges, SimpleChanges, inject, signal } from '@angular/core';
import {
  DocumentsService,
  DocumentDto,
  DocumentType
} from '../../core/services/documents.service';

@Component({
  selector: 'app-pet-documents',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="documents-section">
      <div class="section-header">
        <div>
          <h2>Documentos e imágenes adjuntos</h2>
          <p>Archivos clínicos asociados a esta mascota.</p>
        </div>
      </div>

      <div class="upload-card">
        <h3>Adjuntar un documento</h3>

        <label for="documentType">Tipo de documento</label>
        <select id="documentType" [(value)]="selectedType"
          (change)="onTypeChange($event)">
          <option value="Exam">Examen</option>
          <option value="XRay">Radiografía</option>
          <option value="Prescription">Receta médica</option>
          <option value="Other">Otro</option>
        </select>

        <label for="documentFile">Seleccionar archivo</label>
        <input
          id="documentFile"
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          (change)="onFileSelected($event)"
        />

        <p class="hint">Formatos permitidos: PDF, JPG y PNG. Máximo 5 MB.</p>

        <button
          type="button"
          (click)="upload()"
          [disabled]="!selectedFile() || uploading()">
          {{ uploading() ? 'Subiendo...' : 'Subir documento' }}
        </button>

        <p class="message" *ngIf="message()">{{ message() }}</p>
      </div>

      <div class="documents-list">
        <h3>Archivos registrados</h3>

        <p *ngIf="loading()">Cargando documentos...</p>

        <p *ngIf="!loading() && documents().length === 0">
          Esta mascota todavía no tiene documentos adjuntos.
        </p>

        <article class="document-item" *ngFor="let doc of documents()">
          <div>
            <strong>{{ doc.fileName }}</strong>
            <p>{{ typeLabel(doc.type) }} · {{ formatSize(doc.sizeBytes) }}</p>
            <small>{{ doc.uploadedAt | date:'dd/MM/yyyy HH:mm' }}</small>
          </div>

          <button type="button" (click)="download(doc)">
            Descargar
          </button>
        </article>
      </div>
    </section>
  `,
  styles: [`
    .documents-section {
      padding: 20px;
      margin: 20px 0;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      background: #fff;
    }

    .section-header h2 {
      margin: 0;
      color: #263445;
      font-size: 20px;
    }

    .section-header p, .hint {
      color: #64748b;
      font-size: 13px;
    }

    .upload-card {
      display: grid;
      gap: 10px;
      margin: 20px 0;
      padding: 16px;
      background: #f8fafc;
      border-radius: 10px;
    }

    .upload-card h3, .documents-list h3 {
      margin: 0 0 8px;
      color: #334155;
    }

    select, input[type="file"] {
      width: 100%;
      padding: 9px;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      background: white;
      box-sizing: border-box;
    }

    button {
      width: fit-content;
      padding: 9px 16px;
      border: none;
      border-radius: 6px;
      background: #2563eb;
      color: white;
      cursor: pointer;
    }

    button:disabled {
      opacity: .5;
      cursor: not-allowed;
    }

    .document-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding: 14px 0;
      border-bottom: 1px solid #e2e8f0;
    }

    .document-item p, .document-item small {
      margin: 5px 0;
      color: #64748b;
    }

    .message {
      color: #334155;
      font-size: 13px;
    }
  `]
})
export class PetDocuments implements OnChanges {
  @Input({ required: true }) petId!: number;

  private readonly documentsService = inject(DocumentsService);

  selectedType: DocumentType = 'Exam';

  // La app no usa zone.js: lo que cambia al llegar una respuesta debe ser un signal
  // para que la pantalla se actualice.
  readonly documents = signal<DocumentDto[]>([]);
  readonly selectedFile = signal<File | null>(null);
  readonly loading = signal(false);
  readonly uploading = signal(false);
  readonly message = signal('');

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['petId'] && this.petId) {
      this.loadDocuments();
    }
  }

  onTypeChange(event: Event): void {
    this.selectedType = (event.target as HTMLSelectElement).value as DocumentType;
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;

    this.message.set('');
    this.selectedFile.set(null);

    if (!file) return;

    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png'
    ];

    if (!allowedTypes.includes(file.type)) {
      this.message.set('Formato no permitido. Seleccione un PDF, JPG o PNG.');
      input.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.message.set('El archivo supera el tamaño máximo de 5 MB.');
      input.value = '';
      return;
    }

    this.selectedFile.set(file);
  }

  loadDocuments(): void {
    this.loading.set(true);

    this.documentsService.getDocuments(this.petId).subscribe({
      next: (documents) => {
        this.documents.set(documents);
        this.loading.set(false);
      },
      error: () => {
        this.message.set('No fue posible cargar los documentos.');
        this.loading.set(false);
      }
    });
  }

  upload(): void {
    const file = this.selectedFile();
    if (!file || this.uploading()) return;

    this.uploading.set(true);
    this.message.set('');

    this.documentsService.uploadDocument(
      this.petId,
      file,
      this.selectedType
    ).subscribe({
      next: () => {
        this.message.set('Documento adjuntado correctamente.');
        this.selectedFile.set(null);
        this.uploading.set(false);
        this.loadDocuments();
      },
      error: () => {
        this.message.set('No se pudo subir el documento. Verifique la conexión con el servidor.');
        this.uploading.set(false);
      }
    });
  }

  download(doc: DocumentDto): void {
    this.documentsService.downloadDocument(doc.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = doc.fileName;
        link.click();
        URL.revokeObjectURL(url);
      },
      error: () => {
        this.message.set('No fue posible descargar el archivo.');
      }
    });
  }

  typeLabel(type: DocumentType): string {
    const labels: Record<DocumentType, string> = {
      Exam: 'Examen',
      XRay: 'Radiografía',
      Prescription: 'Receta médica',
      Other: 'Otro'
    };

    return labels[type];
  }

  formatSize(bytes: number): string {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
}

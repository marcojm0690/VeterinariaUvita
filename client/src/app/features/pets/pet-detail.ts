import { Component, inject, OnInit, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { map, switchMap } from 'rxjs';

import { Owner, Pet } from '../../core/models';
import { PetService } from '../../core/services/pet.service';
import { environment } from '../../../environments/environment';
import { TratamientosMedicamentosComponent } from '../../components/tratamientos-medicamentos/tratamientos-medicamentos.component';

@Component({
  selector: 'app-pet-detail',
  imports: [FormsModule, TratamientosMedicamentosComponent],
  template: `
    <h1>Consulta de información</h1>
    <p>Seleccione una mascota para consultar sus datos y los de su propietario.</p>

    <div class="consulta">
      <label for="mascota">Mascota:</label>
      <select
        id="mascota"
        #seleccion
        (change)="consultar(seleccion.value)"
      >
        <option value="">Seleccione una mascota</option>
        @for (m of mascotas(); track m.id) {
          <option [value]="m.id" [selected]="mascota()?.id === m.id">{{ m.name }}</option>
import { ClinicalEvolutions } from './clinical-evolutions';
import { PetFollowUps } from './pet-follow-ups';

function parseFecha(valor: string): Date | null {
  const [anio, mes, dia] = valor.substring(0, 10).split('-').map(Number);
  if (!anio || !mes || !dia) return null;
  return new Date(anio, mes - 1, dia);
}

@Component({
  selector: 'app-pet-detail',
  imports: [MatButtonModule, MatIconModule, RouterLink, ClinicalEvolutions, PetFollowUps],
  template: `
    <svg width="0" height="0" style="position: absolute" aria-hidden="true" focusable="false">
      <symbol id="vet-paw" viewBox="0 0 64 64">
        <ellipse cx="32" cy="43" rx="15" ry="12" />
        <ellipse cx="13" cy="29" rx="6" ry="8" transform="rotate(-20 13 29)" />
        <ellipse cx="25" cy="17" rx="6" ry="8.5" transform="rotate(-6 25 17)" />
        <ellipse cx="39" cy="17" rx="6" ry="8.5" transform="rotate(6 39 17)" />
        <ellipse cx="51" cy="29" rx="6" ry="8" transform="rotate(20 51 29)" />
      </symbol>
    </svg>

    <section class="card">
      <header class="header">
        <div class="badge" aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 64 64" fill="currentColor">
            <use href="#vet-paw" />
          </svg>
        </div>
        <div class="titles">
          <h1>{{ pet()?.name ?? 'Detalle de mascota' }}</h1>
          <p class="subtitle">Información de la mascota y de su propietario</p>
        </div>
      </header>

      <div class="body">
        @if (noEncontrada()) {
          <p class="message">No se encontró la mascota solicitada.</p>
        } @else if (!pet()) {
          <p class="message">Cargando...</p>
        } @else {
          @let p = pet()!;

          <div class="group">
            <div class="section-label">La mascota</div>
            <dl class="grid">
              <div><dt>Nombre</dt><dd>{{ p.name }}</dd></div>
              <div><dt>Especie</dt><dd><span class="chip">{{ p.species }}</span></dd></div>
              <div><dt>Raza</dt><dd>{{ p.breed || 'Sin registrar' }}</dd></div>
              <div><dt>Fecha de nacimiento</dt><dd>{{ nacimiento() }}</dd></div>
              <div><dt>Edad</dt><dd>{{ edad() }}</dd></div>
              <div><dt>Peso</dt><dd>{{ p.weightKg ? p.weightKg + ' kg' : 'Sin registrar' }}</dd></div>
            </dl>
          </div>

          <div class="group">
            <div class="section-label">Propietario</div>
            <dl class="grid">
              <div><dt>Nombre</dt><dd>{{ p.ownerName || 'Sin registrar' }}</dd></div>
              <div>
                <dt>Teléfono</dt>
                <dd>{{ propietario()?.phone || 'Sin teléfono' }}</dd>
              </div>
              <div>
                <dt>Correo</dt>
                <dd class="email">{{ propietario()?.email || 'Sin correo' }}</dd>
              </div>
            </dl>
          </div>

          <section class="group" aria-labelledby="vaccination-title">
            <h2 id="vaccination-title" class="section-label">Registrar vacuna aplicada</h2>
            <p>Paciente: <strong>{{ p.name }}</strong></p>

            <form
              #vaccinationForm
              (submit)="$event.preventDefault(); guardarVacuna(p.id, vaccinationForm, vaccineName.value, vaccineDate.value, vaccineNotes.value)"
            >
              <fieldset [disabled]="guardandoVacuna()">
                <div>
                  <label for="vaccine-name">Nombre o tipo de vacuna</label>
                  <input #vaccineName id="vaccine-name" type="text" required />
                </div>

                <div>
                  <label for="vaccination-date">Fecha de aplicación</label>
                  <input #vaccineDate id="vaccination-date" type="date" required />
                </div>

                <div>
                  <label for="vaccination-notes">Observaciones</label>
                  <textarea #vaccineNotes id="vaccination-notes" rows="3"></textarea>
                </div>

                <button mat-flat-button type="submit">
                  {{ guardandoVacuna() ? 'Guardando…' : 'Guardar vacuna' }}
                </button>
              </fieldset>

              <p role="status">{{ mensajeVacuna() }}</p>
            </form>
          </section>

          <app-clinical-evolutions [petId]="p.id" />
          <app-pet-follow-ups [patientName]="p.name" />
        }
      </select>
    </div>

    @if (cargando()) {
      <p>Consultando información...</p>
        <div class="actions">
          <a mat-button routerLink="/pets"><mat-icon>arrow_back</mat-icon>Volver a la lista</a>
          @if (pet(); as p) {
            <a mat-button [routerLink]="['/pets', p.id, 'summary']">
              <mat-icon>summarize</mat-icon>Resumen clínico
            </a>
            <a mat-button [routerLink]="['/pets', p.id, 'timeline']">
              <mat-icon>timeline</mat-icon>Evolución cronológica
            </a>
            <a mat-flat-button [routerLink]="['/pets', p.id]"><mat-icon>edit</mat-icon>Editar</a>
          }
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

    @if (error()) {
      <p class="error">{{ error() }}</p>
    }

    @if (mensajeExito()) {
      <p class="success">{{ mensajeExito() }}</p>
    }

    @if (mascota(); as m) {
      <section class="panel">
        <div class="panel-header">
          <h2>Datos de la mascota</h2>
          @if (!editando()) {
            <button type="button" (click)="iniciarEdicion(m)">Editar</button>
          }
        </div>

        @if (!editando()) {
          <p><strong>Nombre:</strong> {{ m.name }}</p>
          <p><strong>Especie:</strong> {{ m.species }}</p>
          <p><strong>Raza:</strong> {{ m.breed || 'No registrada' }}</p>
          <p><strong>Fecha de nacimiento:</strong>
            {{ m.birthDate || 'No registrada' }}</p>
          <p><strong>Peso:</strong>
            {{ m.weightKg == null ? 'No registrado' : m.weightKg + ' kg' }}
          </p>
        } @else {
          <form (ngSubmit)="guardarCambios(m.id)" class="edit-form">
            <label>
              Nombre:
              <input type="text" name="editName" [(ngModel)]="editForm.name" required />
            </label>

            <label>
              Especie:
              <select name="editSpecies" [(ngModel)]="editForm.species" required>
                <option value="Perro">Perro</option>
                <option value="Gato">Gato</option>
                <option value="Ave">Ave</option>
                <option value="Conejo">Conejo</option>
                <option value="Otro">Otro</option>
              </select>
            </label>

            <label>
              Raza:
              <input type="text" name="editBreed" [(ngModel)]="editForm.breed" />
            </label>

            <label>
              Fecha de nacimiento:
              <input type="date" name="editBirthDate" [(ngModel)]="editForm.birthDate" />
            </label>

            <label>
              Peso (kg):
              <input type="number" step="0.01" name="editWeightKg" [(ngModel)]="editForm.weightKg" />
            </label>

            <div class="actions">
              <button type="submit" [disabled]="guardando()">
                {{ guardando() ? 'Guardando...' : 'Guardar cambios' }}
              </button>
              <button type="button" (click)="cancelarEdicion()" [disabled]="guardando()">
                Cancelar
              </button>
            </div>
          </form>
        }
      </section>

      <section class="panel">
        <h2>Tratamientos y medicamentos</h2>
        <app-tratamientos-medicamentos [petId]="m.id"></app-tratamientos-medicamentos>
      </section>
    }

    @if (propietario(); as o) {
      <section class="panel">
        <h2>Datos del propietario</h2>
        <p><strong>Nombre:</strong> {{ o.firstName }} {{ o.lastName }}</p>
        <p><strong>Correo:</strong> {{ o.email }}</p>
        <p><strong>Teléfono:</strong> {{ o.phone }}</p>
        <p><strong>Dirección:</strong>
          {{ o.address || 'No registrada' }}</p>
      </section>
    }
  `,
  styles: `
    .consulta {
      margin: 20px 0;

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

    select {
      padding: 10px;
      margin-left: 10px;
      min-width: 220px;
    }

    .panel {
      border: 1px solid #ddd;
      border-radius: 8px;
      padding: 20px;
      margin-top: 20px;
    }

    .panel-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
    }

    .edit-form {
      display: flex;
      flex-direction: column;
      gap: 12px;
      max-width: 400px;
    }

    .edit-form label {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .edit-form input,
    .edit-form select {
      margin-left: 0;
      padding: 8px;
    }

    fieldset {
      display: grid;
      gap: 12px;
      min-width: 0;
      margin: 0;
      padding: 0;
      border: 0;
    }

    fieldset label {
      display: block;
      margin-bottom: 4px;
      color: var(--vet-ink);
    }

    fieldset input,
    fieldset textarea {
      box-sizing: border-box;
      width: 100%;
      max-width: 420px;
      padding: 8px;
      border: 1px solid var(--vet-line);
      font: inherit;
    }

    fieldset button {
      justify-self: start;
    }

    .actions {
      display: flex;
      gap: 10px;
      margin-top: 6px;
    }

    .error {
      color: #c62828;
    }

    .success {
      color: #2e7d32;
    @media (max-width: 560px) {
      .header,
      .body {
        padding-left: 22px;
        padding-right: 22px;
      }

      .grid {
        grid-template-columns: 1fr;
      }

      h1 {
        font-size: 1.5rem;
      }
    }
  `,
})
export class PetDetail implements OnInit {
  private readonly petService = inject(PetService);
  private readonly http = inject(HttpClient);
  private readonly ownerService = inject(OwnerService);

  readonly id = input<string>();

  protected readonly mascotas = signal<Pet[]>([]);
  protected readonly mascota = signal<Pet | null>(null);
  protected readonly propietario = signal<Owner | null>(null);
  protected readonly cargando = signal(false);
  protected readonly editando = signal(false);
  protected readonly guardando = signal(false);
  protected readonly error = signal('');
  protected readonly mensajeExito = signal('');

  protected editForm = {
    name: '',
    species: 'Perro',
    breed: '',
    birthDate: '',
    weightKg: null as number | null,
    ownerId: 0,
  };
  protected readonly noEncontrada = signal(false);
  protected readonly guardandoVacuna = signal(false);
  protected readonly mensajeVacuna = signal('');

  protected readonly nacimiento = computed(() => {
    const valor = this.pet()?.birthDate;
    const fecha = valor ? parseFecha(valor) : null;
    return fecha
      ? fecha.toLocaleDateString('es-CR', { day: 'numeric', month: 'long', year: 'numeric' })
      : 'Sin registrar';
  });

  protected readonly edad = computed(() => {
    const valor = this.pet()?.birthDate;
    const fecha = valor ? parseFecha(valor) : null;
    if (!fecha) return 'Sin registrar';

    const hoy = new Date();
    let meses = (hoy.getFullYear() - fecha.getFullYear()) * 12 + hoy.getMonth() - fecha.getMonth();
    if (hoy.getDate() < fecha.getDate()) meses--;
    if (meses < 0) return 'Sin registrar';

    const anios = Math.floor(meses / 12);
    const resto = meses % 12;
    const textoAnios = `${anios} ${anios === 1 ? 'año' : 'años'}`;
    const textoMeses = `${resto} ${resto === 1 ? 'mes' : 'meses'}`;

    if (anios === 0) return textoMeses;
    return resto === 0 ? textoAnios : `${textoAnios} y ${textoMeses}`;
  });

  ngOnInit(): void {
    this.cargarMascotas();
  }

  private cargarMascotas(): void {
    this.petService.getAll().subscribe({
      next: (datos) => this.mascotas.set(datos),
      error: () => this.error.set('No se pudo cargar la lista de mascotas.'),
    });
  }

  consultar(valor: string): void {
    const id = Number(valor);

    this.mascota.set(null);
    this.propietario.set(null);
    this.editando.set(false);
    this.error.set('');
    this.mensajeExito.set('');

    if (!Number.isInteger(id) || id <= 0) {
      return;
    }

    this.cargando.set(true);

    this.petService.getById(id).pipe(
      switchMap((mascota) =>
        this.http.get<Owner>(
          `${environment.apiUrl}/owners/${mascota.ownerId}`
        ).pipe(
          map((propietario) => ({ mascota, propietario }))
        )
      )
    ).subscribe({
      next: ({ mascota, propietario }) => {
        this.mascota.set(mascota);
        this.propietario.set(propietario);
        this.cargando.set(false);
      },
      error: () => {
        this.error.set('No se pudo consultar la información solicitada.');
        this.cargando.set(false);
      },
    });
  }

  iniciarEdicion(m: Pet): void {
    this.mensajeExito.set('');
    this.error.set('');
    this.editForm = {
      name: m.name,
      species: m.species || 'Perro',
      breed: m.breed || '',
      birthDate: m.birthDate ? String(m.birthDate).slice(0, 10) : '',
      weightKg: m.weightKg ?? null,
      ownerId: m.ownerId,
    };
    this.editando.set(true);
  }

  cancelarEdicion(): void {
    this.editando.set(false);
    this.error.set('');
  }

  guardarCambios(id: number): void {
    if (!this.editForm.name.trim()) {
      this.error.set('El nombre de la mascota es obligatorio.');
      return;
    }

    this.guardando.set(true);
    this.error.set('');
    this.mensajeExito.set('');

    const payload = {
      name: this.editForm.name.trim(),
      species: this.editForm.species,
      breed: this.editForm.breed?.trim() || null,
      birthDate: this.editForm.birthDate || null,
      weightKg: this.editForm.weightKg === null || this.editForm.weightKg === ('' as unknown as number)
        ? null
        : Number(this.editForm.weightKg),
      ownerId: Number(this.editForm.ownerId),
    };

    this.http
      .put<void>(`${environment.apiUrl}/pets/${id}`, payload)
      .pipe(switchMap(() => this.petService.getById(id)))
      .subscribe({
        next: (actualizada) => {
          this.mascota.set(actualizada);
          this.editando.set(false);
          this.guardando.set(false);
          this.mensajeExito.set('Datos de la mascota actualizados correctamente.');
          this.cargarMascotas();
        },
        error: () => {
          this.error.set('No se pudieron guardar los cambios de la mascota.');
          this.guardando.set(false);
    this.petService.getById(Number(idMascota)).subscribe({
      next: (mascota) => {
        this.pet.set(mascota);

        this.ownerService.getAll().subscribe((duenos) => {
          this.propietario.set(duenos.find((dueno) => dueno.id === mascota.ownerId) ?? null);
        });
      },
      error: () => this.noEncontrada.set(true),
    });
  }

  protected guardarVacuna(
    petId: number,
    form: HTMLFormElement,
    nombre: string,
    fecha: string,
    observaciones: string,
  ): void {
    if (this.guardandoVacuna()) return;

    const name = nombre.trim();
    if (!name || !fecha) {
      this.mensajeVacuna.set('Ingresá el nombre de la vacuna y la fecha de aplicación.');
      return;
    }

    const notes = observaciones.trim();
    this.mensajeVacuna.set('');
    this.guardandoVacuna.set(true);

    this.petService
      .registerVaccination(petId, {
        name,
        date: fecha,
        ...(notes ? { notes } : {}),
      })
      .subscribe({
        next: () => {
          form.reset();
          this.guardandoVacuna.set(false);
          this.mensajeVacuna.set('Vacuna registrada correctamente.');
        },
        error: () => {
          this.guardandoVacuna.set(false);
          this.mensajeVacuna.set('No se pudo registrar la vacuna. Intentá de nuevo.');
        },
      });
  }
}

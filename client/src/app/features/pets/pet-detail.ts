import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { catchError, map, of, switchMap } from 'rxjs';

import { MedicalRecord, Owner, Pet, VitalSign } from '../../core/models';
import { MedicalRecordService } from '../../core/services/medical-record.service';
import { OwnerService } from '../../core/services/owner.service';
import { PetService } from '../../core/services/pet.service';
import { ClinicalEvolutions } from './clinical-evolutions';
import { PetFollowUps } from './pet-follow-ups';
import { PetTreatmentHistory } from './pet-treatment-history';
import { TratamientosMedicamentosComponent } from '../../components/tratamientos-medicamentos/tratamientos-medicamentos.component';


import { VaccinationService } from '../../core/services/vaccination.service';

// Convierte una fecha YYYY-MM-DD en una fecha local.
function parseFecha(valor: string): Date | null {
  const [anio, mes, dia] = valor.substring(0, 10).split('-').map(Number);
  if (!anio || !mes || !dia) return null;
  return new Date(anio, mes - 1, dia);
}

// Información de las vacunas que mostramos en pantalla.
interface VacunaVista {
  nombre: string;
  fechaAplicacion: string;
  observaciones: string | null;
}


// Este componente muestra todos los datos de una mascota y de su propietario.
@Component({
  selector: 'app-pet-detail',
  imports: [MatButtonModule, MatIconModule, RouterLink, ClinicalEvolutions, PetFollowUps, TratamientosMedicamentosComponent, PetTreatmentHistory],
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
        @if (!id()) {
          <div class="selector">
            <label for="mascota">Mascota:</label>
            <select #seleccion id="mascota" (change)="consultar(seleccion.value)">
              <option value="">Seleccione una mascota</option>
              @for (m of mascotas(); track m.id) {
                <option [value]="m.id" [selected]="pet()?.id === m.id">{{ m.name }}</option>
              }
            </select>
          </div>
        }

        @if (noEncontrada()) {
          <p class="message">No se encontró la mascota solicitada.</p>
        } @else if (!pet()) {
          <p class="message">{{ id() ? 'Cargando...' : 'Seleccione una mascota para consultar sus datos.' }}</p>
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

          
        <div class="group">
      <div class="section-label">Historial de vacunación</div>

    @if (cargandoVacunas()) {
    <p class="message">Cargando historial de vacunación...</p>
  } @else if (errorVacunas()) {
    <p class="message">No se pudo consultar el historial de vacunación.</p>
  } @else if (vacunas().length === 0) {
    <p class="message">Este paciente no tiene vacunas registradas.</p>
} @else {
  
<p>
  {{ vacunas().length === 1
    ? 'Se encontró 1 vacuna registrada.'
    : 'Se encontraron ' + vacunas().length + ' vacunas registradas.' }}
</p>


  @if (vacunasVista().length === 0) {
    <p class="message">
      Pendiente de mostrar los detalles del historial de vacunación.
    </p>
  } @else {
    @for (vacuna of vacunasVista(); track $index) {
      <dl class="grid">
        <div>
          <dt>Vacuna</dt>
          <dd>{{ vacuna.nombre }}</dd>
        </div>
        <div>
          <dt>Fecha de aplicación</dt>
          <dd>{{ formatearFechaVacuna(vacuna.fechaAplicacion) }}</dd>

        </div>
        <div>
          <dt>Observaciones</dt>
          <dd>{{ vacuna.observaciones || 'Sin observaciones' }}</dd>
        </div>
      </dl>
    } 
  }
}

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

          <section class="group" aria-labelledby="treatments-title">
            <h2 id="treatments-title" class="section-label">Tratamientos y medicamentos</h2>
            <app-tratamientos-medicamentos [petId]="p.id" />
            <app-pet-treatment-history [petId]="p.id" />
          </section>

          <app-clinical-evolutions [petId]="p.id" />
          <app-pet-follow-ups [petId]="p.id" [patientName]="p.name" />
        }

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
      letter-spacing: 0.2px;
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
      gap: 28px;
      padding: 28px 40px 32px;
    }

    .message {
      margin: 0;
      padding: 24px 0;
      text-align: center;
      color: var(--vet-muted);
    }

    .section-label {
      display: flex;
      align-items: center;
      gap: 14px;
      margin-bottom: 16px;
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--vet-muted);
    }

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

    .grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 20px 24px;
      margin: 0;
    }

    .grid div {
      min-width: 0;
    }

    dt {
      margin-bottom: 4px;
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--vet-muted);
    }

    dd {
      margin: 0;
      font-size: 1.05rem;
      color: var(--vet-ink);
    }

    .email {
      overflow-wrap: anywhere;
    }

    .chip {
      display: inline-block;
      padding: 3px 12px;
      font-size: 0.9rem;
      font-weight: 600;
      color: var(--vet-sea-ink);
      background: var(--vet-sand);
      border: 1px solid var(--vet-line);
      border-radius: 999px;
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

    .selector select {
      min-width: 220px;
      margin-left: 10px;
      padding: 8px;
      border: 1px solid var(--vet-line);
      font: inherit;
    }

    .actions {
      display: flex;
      gap: 10px;
      justify-content: flex-end;
    }

    .actions a:first-child {
      color: var(--vet-muted);
    }

    @media (max-width: 860px) {
      .grid {
        grid-template-columns: 1fr 1fr;
      }
    }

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
  private readonly medicalRecordService = inject(MedicalRecordService);
  private readonly ownerService = inject(OwnerService);

private readonly vaccinationService = inject(VaccinationService);


  // El ID de la mascota llega desde la ruta (/pets/:id/details).
  readonly id = input<string>();
  protected readonly mascotas = signal<Pet[]>([]);

  protected readonly pet = signal<Pet | null>(null);
  protected readonly propietario = signal<Owner | null>(null);
  protected readonly noEncontrada = signal(false);
  protected readonly guardandoVacuna = signal(false);
  protected readonly mensajeVacuna = signal('');
  protected readonly signosVitales = signal<VitalSign[]>([]);
  protected readonly signoEditando = signal<number | null>(null);
  protected readonly guardandoSignos = signal(false);
  protected readonly mensajeSignos = signal('');
  protected readonly estadoSignos = signal<'idle' | 'ok' | 'error' | 'saving'>('idle');
  protected readonly campoInvalido = signal<string | null>(null);


  protected readonly vacunas = signal<unknown[]>([]);
  protected readonly cargandoVacunas = signal(false);
  protected readonly errorVacunas = signal(false);

  protected readonly vacunasVista = signal<VacunaVista[]>([]);


  // Fecha de nacimiento en formato legible, por ejemplo "14 de mayo de 2020".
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


protected formatearFechaVacuna(valor: string): string {
    const fechaUtc = /(?:Z|[+-]\d{2}:\d{2})$/i.test(valor) ? valor : `${valor}Z`;
    const fecha = new Date(fechaUtc);


  if (Number.isNaN(fecha.getTime())) {
    return 'Fecha no disponible';
  }

  return fecha.toLocaleDateString('es-CR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Costa_Rica'
  });
}


  ngOnInit(): void {
    const idMascota = this.id();
    if (!idMascota) {
      this.petService.getAll().subscribe({
        next: (datos) => this.mascotas.set(datos),
        error: () => this.noEncontrada.set(true),
      });
      return;
    }

    this.cargar(Number(idMascota));
  }

  protected consultar(valor: string): void {
    const idMascota = Number(valor);
    this.pet.set(null);
    this.propietario.set(null);
    this.noEncontrada.set(false);
    this.mensajeVacuna.set('');
    this.mensajeSignos.set('');
    this.estadoSignos.set('idle');
    this.campoInvalido.set(null);
    this.signosVitales.set([]);
    if (Number.isInteger(idMascota) && idMascota > 0) {
      this.cargar(idMascota);
    }
  }

  private cargar(idMascota: number): void {
    this.petService.getById(idMascota).subscribe({
      next: (mascota) => {
        this.pet.set(mascota);
    //buscar vacunas de la mascota
    this.cargandoVacunas.set(true);
    this.errorVacunas.set(false);


    this.vaccinationService.getByPetId(mascota.id).subscribe({
      next: (vacunas) => {
  this.vacunas.set(vacunas);

  this.vacunasVista.set(
    vacunas.map((vacuna) => ({
      nombre: vacuna.vaccineName,
      fechaAplicacion: vacuna.applicationDate,
      observaciones: vacuna.notes
    }))
  );

  this.cargandoVacunas.set(false);
},


  
error: () => {
  this.vacunas.set([]);
  this.vacunasVista.set([]);
  this.errorVacunas.set(true);
  this.cargandoVacunas.set(false);
}


});

        this.ownerService.getAll().subscribe((duenos) => {
          this.propietario.set(duenos.find((dueno) => dueno.id === mascota.ownerId) ?? null);
        });
      },
      error: () => this.noEncontrada.set(true),
    });
  }

  private cargarSignos(idMascota: number): void {
    this.petService.getVitalSigns(idMascota).subscribe({
      next: (respuesta) => {
        this.signosVitales.set(
          [...respuesta].sort(
            (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
          ),
        );
      },
      error: () => this.signosVitales.set([]),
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

  private leerNumero(texto: string): number | null {
    const limpio = texto.trim();
    return limpio === '' ? null : Number(limpio);
  }

  private rechazarSignos(campo: string, mensaje: string): void {
    this.campoInvalido.set(campo);
    this.estadoSignos.set('error');
    this.mensajeSignos.set(mensaje);
    document.getElementById(campo)?.focus();
  }

  protected guardarEdicionSigno(
    signo: VitalSign,
    pesoTexto: string,
    temperaturaTexto: string,
    frecuenciaCardiacaTexto: string,
    frecuenciaRespiratoriaTexto: string,
    observaciones: string,
  ): void {
    const peso = this.leerNumero(pesoTexto);
    const temperatura = this.leerNumero(temperaturaTexto);
    const frecuenciaCardiaca = this.leerNumero(frecuenciaCardiacaTexto);
    const frecuenciaRespiratoria = this.leerNumero(frecuenciaRespiratoriaTexto);
    const notes = observaciones.trim();

    if (
      peso === null || peso < 0.01 || peso > 200 ||
      temperatura === null || temperatura < 30 || temperatura > 45 ||
      frecuenciaCardiaca === null || !Number.isInteger(frecuenciaCardiaca) ||
      frecuenciaCardiaca < 1 || frecuenciaCardiaca > 400 ||
      frecuenciaRespiratoria === null || !Number.isInteger(frecuenciaRespiratoria) ||
      frecuenciaRespiratoria < 1 || frecuenciaRespiratoria > 200
    ) {
      this.estadoSignos.set('error');
      this.mensajeSignos.set('Revisa los valores ingresados antes de guardar.');
      return;
    }

    this.petService.updateVitalSign(signo.id, {
      date: signo.date,
      weightKg: peso,
      temperatureC: temperatura,
      heartRate: frecuenciaCardiaca,
      respiratoryRate: frecuenciaRespiratoria,
      ...(notes ? { notes } : {}),
    }).subscribe({
      next: () => {
        this.signoEditando.set(null);
        this.cargarSignos(signo.petId);
        this.estadoSignos.set('ok');
        this.mensajeSignos.set('Signos vitales actualizados correctamente.');
      },
      error: () => {
        this.estadoSignos.set('error');
        this.mensajeSignos.set('No se pudieron actualizar los signos vitales.');
      },
    });
  }

  protected eliminarSigno(signo: VitalSign): void {
    const confirmar = window.confirm(
      '¿Estás seguro de que deseas eliminar este registro de signos vitales? Esta acción no se puede deshacer.',
    );

    if (!confirmar) {
      return;
    }

    this.petService.deleteVitalSign(signo.id).subscribe({
      next: () => {
        this.signoEditando.set(null);
        this.cargarSignos(signo.petId);
        this.estadoSignos.set('ok');
        this.mensajeSignos.set('Registro eliminado correctamente.');
      },
      error: () => {
        this.estadoSignos.set('error');
        this.mensajeSignos.set('No se pudo eliminar el registro.');
      },
    });
  }

  protected guardarSignosVitales(
    petId: number,
    form: HTMLFormElement,
    pesoTexto: string,
    temperaturaTexto: string,
    frecuenciaCardiacaTexto: string,
    frecuenciaRespiratoriaTexto: string,
    observaciones: string,
  ): void {
    if (this.guardandoSignos()) return;

    const peso = this.leerNumero(pesoTexto);
    const temperatura = this.leerNumero(temperaturaTexto);
    const frecuenciaCardiaca = this.leerNumero(frecuenciaCardiacaTexto);
    const frecuenciaRespiratoria = this.leerNumero(frecuenciaRespiratoriaTexto);
    const notes = observaciones.trim();

    if (peso === null) {
      return this.rechazarSignos('weight', 'Debes ingresar el peso de la mascota.');
    }
    if (!Number.isFinite(peso) || peso < 0.01 || peso > 200) {
      return this.rechazarSignos('weight', 'El peso debe estar entre 0.01 y 200 kg.');
    }

    if (temperatura === null) {
      return this.rechazarSignos('temperature', 'Debes ingresar la temperatura de la mascota.');
    }
    if (!Number.isFinite(temperatura) || temperatura < 30 || temperatura > 45) {
      return this.rechazarSignos('temperature', 'La temperatura debe estar entre 30 y 45 °C.');
    }

    if (frecuenciaCardiaca === null) {
      return this.rechazarSignos('heart-rate', 'Debes ingresar la frecuencia cardíaca.');
    }
    if (!Number.isInteger(frecuenciaCardiaca) || frecuenciaCardiaca < 1 || frecuenciaCardiaca > 400) {
      return this.rechazarSignos(
        'heart-rate',
        'La frecuencia cardíaca debe ser un número entero entre 1 y 400 lpm.',
      );
    }

    if (frecuenciaRespiratoria === null) {
      return this.rechazarSignos('respiratory-rate', 'Debes ingresar la frecuencia respiratoria.');
    }
    if (
      !Number.isInteger(frecuenciaRespiratoria) ||
      frecuenciaRespiratoria < 1 ||
      frecuenciaRespiratoria > 200
    ) {
      return this.rechazarSignos(
        'respiratory-rate',
        'La frecuencia respiratoria debe ser un número entero entre 1 y 200 rpm.',
      );
    }

    if (notes.length > 1000) {
      return this.rechazarSignos(
        'vital-notes',
        'Las observaciones no pueden superar los 1000 caracteres.',
      );
    }

    this.campoInvalido.set(null);
    this.estadoSignos.set('saving');
    this.mensajeSignos.set('Registrando signos vitales...');
    this.guardandoSignos.set(true);

    this.medicalRecordService
      .getByPet(petId)
      .pipe(
        catchError(() => of([] as MedicalRecord[])),
        map(
          (registros) =>
            [...registros].sort(
              (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
            )[0]?.id,
        ),
        switchMap((medicalRecordId) =>
          this.petService.registerVitalSigns(petId, {
            weightKg: peso,
            temperatureC: temperatura,
            heartRate: frecuenciaCardiaca,
            respiratoryRate: frecuenciaRespiratoria,
            ...(medicalRecordId ? { medicalRecordId } : {}),
            ...(notes ? { notes } : {}),
          }),
        ),
      )
      .subscribe({
        next: () => {
          this.cargarSignos(petId);
          const mascota = this.pet();

          const terminar = (mensaje: string, estado: 'ok' | 'error' = 'ok') => {
            form.reset();
            this.guardandoSignos.set(false);
            this.estadoSignos.set(estado);
            this.mensajeSignos.set(mensaje);
          };

          if (!mascota || mascota.weightKg === peso) {
            terminar('Los signos vitales se registraron correctamente.');
            return;
          }

          this.petService.updateWeight(mascota, peso).subscribe({
            next: () => {
              this.pet.set({ ...mascota, weightKg: peso });
              terminar('Los signos vitales se registraron correctamente.');
            },
            error: () => {
              terminar(
                'Los signos vitales se registraron, pero no se pudo actualizar el peso de la ficha.',
                'error',
              );
            },
          });
        },
        error: () => {
          this.guardandoSignos.set(false);
          this.estadoSignos.set('error');
          this.mensajeSignos.set(
            'No se pudieron registrar los signos vitales. Inténtalo nuevamente.',
          );
        },
      });
  }
}

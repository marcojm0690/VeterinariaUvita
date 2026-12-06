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
        }
      </select>
    </div>

    @if (cargando()) {
      <p>Consultando información...</p>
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
    }
  `,
})
export class PetDetail implements OnInit {
  private readonly petService = inject(PetService);
  private readonly http = inject(HttpClient);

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
        },
      });
  }
}

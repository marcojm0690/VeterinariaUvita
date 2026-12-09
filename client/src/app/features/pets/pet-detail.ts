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
import { TratamientosMedicamentosComponent } from '../../components/tratamientos-medicamentos/tratamientos-medicamentos.component';

function parseFecha(valor: string): Date | null {
  const [anio, mes, dia] = valor.substring(0, 10).split('-').map(Number);
  if (!anio || !mes || !dia) return null;
  return new Date(anio, mes - 1, dia);
}

@Component({
  selector: 'app-pet-detail',
  imports: [
    DatePipe,
    MatButtonModule,
    MatIconModule,
    RouterLink,
    ClinicalEvolutions,
    PetFollowUps,
    TratamientosMedicamentosComponent,
  ],
  templateUrl: './pet-detail.html',
  styleUrl: './pet-detail.scss',
})
export class PetDetail implements OnInit {
  private readonly petService = inject(PetService);
  private readonly medicalRecordService = inject(MedicalRecordService);
  private readonly ownerService = inject(OwnerService);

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
        this.cargarSignos(mascota.id);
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

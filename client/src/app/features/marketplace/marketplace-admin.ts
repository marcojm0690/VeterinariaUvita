import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';

import { MarketplaceStore } from './marketplace.store';

@Component({
  selector: 'app-marketplace-admin',
  imports: [MatButtonModule, MatFormFieldModule, MatInputModule],
  template: `
    <h2>Solicitudes pendientes</h2>
    @for (s of pending(); track s.id) {
      <div class="mk-card">
        <h3>{{ s.name }}</h3>
        <p class="mk-muted">{{ s.legalId }} · {{ s.phone }} · {{ s.email }}</p>
        <p>{{ s.description }}</p>
        <div class="mk-row">
          <button mat-flat-button type="button" (click)="store.approve(s.id)">Aprobar</button>
          <mat-form-field subscriptSizing="dynamic">
            <mat-label>Motivo del rechazo</mat-label>
            <input matInput #reason />
          </mat-form-field>
          <button mat-button type="button" (click)="reject(s.id, reason.value)">Rechazar</button>
        </div>
      </div>
    } @empty {
      <p class="mk-muted">No hay solicitudes pendientes.</p>
    }

    <h2>Tiendas</h2>
    @for (s of others(); track s.id) {
      <div class="mk-card mk-row mk-between">
        <div>
          <strong>{{ s.name }}</strong> <span class="mk-chip">{{ s.status }}</span>
        </div>
        @if (s.status === 'Aprobada') {
          <button mat-stroked-button type="button" (click)="store.suspend(s.id)">Suspender</button>
        } @else if (s.status === 'Suspendida') {
          <button mat-flat-button type="button" (click)="store.approve(s.id)">Reactivar</button>
        }
      </div>
    }
  `,
})
export class MarketplaceAdmin {
  protected readonly store = inject(MarketplaceStore);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly pending = computed(() =>
    this.store.sellers().filter((s) => s.status === 'Pendiente'),
  );
  protected readonly others = computed(() =>
    this.store.sellers().filter((s) => s.status !== 'Pendiente'),
  );

  protected reject(id: number, reason: string): void {
    const error = this.store.reject(id, reason);
    if (error) this.snackBar.open(error, 'Cerrar', { duration: 3000 });
  }
}

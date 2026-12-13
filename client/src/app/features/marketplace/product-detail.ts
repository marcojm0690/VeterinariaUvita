import { Component, computed, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';

import { CATEGORY_ICONS, colones } from './marketplace.models';
import { MarketplaceStore } from './marketplace.store';

@Component({
  selector: 'app-product-detail',
  imports: [RouterLink, MatButtonModule, MatIconModule],
  template: `
    <p><a routerLink="/tienda">← Volver al catálogo</a></p>
    @if (product(); as p) {
      <article class="mk-card">
        <div class="mk-art" aria-hidden="true">
          <mat-icon>{{ icons[p.category] }}</mat-icon>
        </div>
        <h2>{{ p.name }}</h2>
        <p class="mk-muted">{{ p.category }} · Vende {{ store.seller(p.sellerId)?.name }}</p>
        <p>{{ p.description }}</p>
        <p class="mk-price">{{ money(p.price) }}</p>
        <p>{{ p.stock ? 'Disponibles: ' + p.stock : 'Agotado' }}</p>
        <button mat-flat-button type="button" [disabled]="!p.stock" (click)="add(p.id)">
          Agregar al carrito
        </button>
      </article>
    } @else {
      <p>Este producto no está disponible.</p>
    }
  `,
})
export class ProductDetail {
  protected readonly store = inject(MarketplaceStore);
  private readonly snackBar = inject(MatSnackBar);

  /** Parámetro de la ruta. */
  readonly id = input.required<string>();

  protected readonly icons = CATEGORY_ICONS;
  protected readonly money = colones;
  protected readonly product = computed(() =>
    this.store.catalog().find((p) => p.id === Number(this.id())),
  );

  protected add(id: number): void {
    this.snackBar.open(this.store.addToCart(id) ?? 'Agregado al carrito', 'Cerrar', {
      duration: 2500,
    });
  }
}

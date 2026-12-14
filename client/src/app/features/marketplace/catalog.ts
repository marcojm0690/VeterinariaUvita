import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';

import { CATEGORIES, CATEGORY_ICONS, colones, Product } from './marketplace.models';
import { MarketplaceStore } from './marketplace.store';

const PAGE_SIZE = 8;

@Component({
  selector: 'app-catalog',
  imports: [
    FormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
  ],
  template: `
    <div class="mk-row">
      <mat-form-field subscriptSizing="dynamic">
        <mat-label>Buscar producto</mat-label>
        <input matInput type="search" [(ngModel)]="query" />
      </mat-form-field>
      <mat-form-field subscriptSizing="dynamic">
        <mat-label>Categoría</mat-label>
        <mat-select [(ngModel)]="category">
          <mat-option value="">Todas</mat-option>
          @for (c of categories; track c) {
            <mat-option [value]="c">{{ c }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
      <mat-form-field subscriptSizing="dynamic">
        <mat-label>Tienda</mat-label>
        <mat-select [(ngModel)]="sellerId">
          <mat-option [value]="0">Todas</mat-option>
          @for (s of shops(); track s.id) {
            <mat-option [value]="s.id">{{ s.name }}</mat-option>
          }
        </mat-select>
      </mat-form-field>
      <mat-form-field subscriptSizing="dynamic">
        <mat-label>Precio máximo (₡)</mat-label>
        <input matInput type="number" min="0" [(ngModel)]="maxPrice" />
      </mat-form-field>
      <mat-form-field subscriptSizing="dynamic">
        <mat-label>Ordenar</mat-label>
        <mat-select [(ngModel)]="sort">
          <mat-option value="recent">Más recientes</mat-option>
          <mat-option value="cheap">Menor precio</mat-option>
          <mat-option value="expensive">Mayor precio</mat-option>
        </mat-select>
      </mat-form-field>
    </div>

    <p class="mk-muted" role="status">
      {{ results().length }} {{ results().length === 1 ? 'producto' : 'productos' }}
    </p>

    <div class="mk-grid">
      @for (p of page(); track p.id) {
        <article class="mk-card">
          <div class="mk-art" aria-hidden="true">
            <mat-icon>{{ icons[p.category] }}</mat-icon>
          </div>
          <h3>
            <a [routerLink]="['producto', p.id]">{{ p.name }}</a>
          </h3>
          <span class="mk-muted">{{ store.seller(p.sellerId)?.name }}</span>
          <span class="mk-price">{{ money(p.price) }}</span>
          <button mat-flat-button type="button" [disabled]="!p.stock" (click)="add(p)">
            {{ p.stock ? 'Agregar al carrito' : 'Agotado' }}
          </button>
        </article>
      }
    </div>

    @if (results().length > page().length) {
      <p>
        <button mat-stroked-button type="button" (click)="pages.set(pages() + 1)">
          Ver más productos
        </button>
      </p>
    }
  `,
})
export class Catalog {
  protected readonly store = inject(MarketplaceStore);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly categories = CATEGORIES;
  protected readonly icons = CATEGORY_ICONS;
  protected readonly money = colones;

  protected readonly query = signal('');
  protected readonly category = signal('');
  protected readonly sellerId = signal(0);
  protected readonly maxPrice = signal<number | null>(null);
  protected readonly sort = signal<'recent' | 'cheap' | 'expensive'>('recent');
  protected readonly pages = signal(1);

  protected readonly shops = computed(() =>
    this.store.sellers().filter((s) => s.status === 'Aprobada'),
  );

  protected readonly results = computed(() => {
    const query = normalize(this.query());
    const max = this.maxPrice();
    const sort = this.sort();

    return this.store
      .catalog()
      .filter((p) => normalize(p.name).includes(query))
      .filter((p) => !this.category() || p.category === this.category())
      .filter((p) => !this.sellerId() || p.sellerId === this.sellerId())
      .filter((p) => !max || p.price <= max)
      .sort((a, b) =>
        sort === 'recent' ? b.id - a.id : sort === 'cheap' ? a.price - b.price : b.price - a.price,
      );
  });

  protected readonly page = computed(() => this.results().slice(0, this.pages() * PAGE_SIZE));

  protected add(product: Product): void {
    const error = this.store.addToCart(product.id);
    this.snackBar.open(error ?? `Agregado: ${product.name}`, 'Cerrar', { duration: 2500 });
  }
}

/** Para buscar sin importar mayúsculas ni tildes. */
function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

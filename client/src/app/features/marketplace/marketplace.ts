import { Component, inject, ViewEncapsulation } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatTabsModule } from '@angular/material/tabs';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { MarketplaceStore } from './marketplace.store';

@Component({
  selector: 'app-marketplace',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatButtonModule, MatTabsModule],
  template: `
    <h1>Tienda</h1>
    <p class="mk-demo">
      <span
        >Demostración con datos ficticios: se guardan solo en este navegador y no hay pagos.</span
      >
      <button mat-button type="button" (click)="store.reset()">Reiniciar datos</button>
    </p>

    <nav mat-tab-nav-bar [tabPanel]="panel" aria-label="Secciones de la tienda">
      @for (tab of tabs; track tab.path) {
        <a
          mat-tab-link
          [routerLink]="tab.path"
          routerLinkActive
          #rla="routerLinkActive"
          [routerLinkActiveOptions]="{ exact: true }"
          [active]="rla.isActive"
        >
          {{ tab.label }}
          @if (tab.path === 'carrito' && store.cartCount()) {
            ({{ store.cartCount() }})
          }
        </a>
      }
    </nav>

    <mat-tab-nav-panel #panel>
      <router-outlet />
    </mat-tab-nav-panel>
  `,
  styleUrl: './marketplace.scss',
  // Las pantallas hijas comparten estos estilos; todos empiezan con app-marketplace
  encapsulation: ViewEncapsulation.None,
})
export class Marketplace {
  protected readonly store = inject(MarketplaceStore);
  protected readonly tabs = [
    { path: './', label: 'Catálogo' },
    { path: 'carrito', label: 'Carrito' },
    { path: 'pedidos', label: 'Mis pedidos' },
    { path: 'mi-tienda', label: 'Mi tienda' },
    { path: 'admin', label: 'Administración' },
  ];
}

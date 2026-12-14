import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { RouterLink } from '@angular/router';

import { MarketplaceStore } from './marketplace.store';
import { OrderCard } from './order-card';

@Component({
  selector: 'app-my-orders',
  imports: [OrderCard, RouterLink, MatButtonModule],
  template: `
    @for (order of store.orders(); track order.id) {
      <app-order-card [order]="order">
        @if (order.status === 'Pendiente') {
          @if (confirming() === order.id) {
            <div class="mk-row">
              <span>¿Cancelar este pedido?</span>
              <button mat-flat-button type="button" (click)="store.cancelByCustomer(order.id)">
                Sí, cancelar
              </button>
              <button mat-button type="button" (click)="confirming.set(0)">No</button>
            </div>
          } @else {
            <button mat-stroked-button type="button" (click)="confirming.set(order.id)">
              Cancelar pedido
            </button>
          }
        }
      </app-order-card>
    } @empty {
      <p>Todavía no tienes pedidos. <a routerLink="/tienda">Ver el catálogo</a></p>
    }
  `,
})
export class MyOrders {
  protected readonly store = inject(MarketplaceStore);
  protected readonly confirming = signal(0);
}

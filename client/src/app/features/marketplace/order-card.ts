import { Component, inject, input } from '@angular/core';

import { formatDate, toIsoDate } from '../../core/dates';
import { colones, Order, orderTotal } from './marketplace.models';
import { MarketplaceStore } from './marketplace.store';

/** Resumen de un pedido; los botones van como contenido. */
@Component({
  selector: 'app-order-card',
  template: `
    <article class="mk-card">
      <div class="mk-row mk-between">
        <h3>Pedido #{{ order().id }} · {{ store.seller(order().sellerId)?.name }}</h3>
        <span class="mk-chip">{{ order().status }}</span>
      </div>
      <p class="mk-muted">{{ date() }} · {{ order().delivery }} · Teléfono {{ order().phone }}</p>
      <ul>
        @for (line of order().lines; track line.productId) {
          <li>{{ line.quantity }} × {{ line.name }} ({{ money(line.price) }} c/u)</li>
        }
      </ul>
      <p class="mk-price">Total: {{ money(total()) }}</p>
      @if (order().cancelReason) {
        <p class="mk-muted">Motivo: {{ order().cancelReason }}</p>
      }
      <ng-content />
    </article>
  `,
})
export class OrderCard {
  protected readonly store = inject(MarketplaceStore);
  readonly order = input.required<Order>();

  protected readonly money = colones;
  protected total = () => orderTotal(this.order());
  protected date = () => formatDate(toIsoDate(new Date(this.order().createdAt)));
}

import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';

import { colones, Delivery } from './marketplace.models';
import { MarketplaceStore } from './marketplace.store';

@Component({
  selector: 'app-cart',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
  ],
  template: `
    @if (placed().length) {
      <div class="mk-card" role="status">
        <h3>¡Pedido confirmado!</h3>
        <p>Números de pedido: {{ placed().join(', ') }}. El pago se acuerda con cada vendedor.</p>
        <a routerLink="/tienda/pedidos">Ver mis pedidos</a>
      </div>
    }

    @for (group of store.cartGroups(); track group.seller.id) {
      <section class="mk-card">
        <h3>{{ group.seller.name }}</h3>
        @for (line of group.lines; track line.product.id) {
          <div class="mk-row mk-between">
            <div>
              <strong>{{ line.product.name }}</strong>
              <div class="mk-muted">{{ money(line.product.price) }} c/u</div>
              @if (line.previousPrice) {
                <div class="mk-error">
                  El precio cambió: antes era {{ money(line.previousPrice) }}.
                </div>
              }
              @if (line.problem) {
                <div class="mk-error">{{ line.problem }} Ajusta la cantidad o quítalo.</div>
              }
            </div>
            <div class="mk-row">
              <button
                mat-icon-button
                type="button"
                aria-label="Quitar una unidad"
                [disabled]="line.quantity <= 1"
                (click)="change(line.product.id, line.quantity - 1)"
              >
                <mat-icon>remove</mat-icon>
              </button>
              <span aria-live="polite">{{ line.quantity }}</span>
              <button
                mat-icon-button
                type="button"
                aria-label="Agregar una unidad"
                (click)="change(line.product.id, line.quantity + 1)"
              >
                <mat-icon>add</mat-icon>
              </button>
              <button mat-button type="button" (click)="store.removeFromCart(line.product.id)">
                Quitar
              </button>
            </div>
          </div>
        }
        <p class="mk-price">Subtotal: {{ money(group.subtotal) }}</p>
      </section>
    } @empty {
      @if (!placed().length) {
        <p>El carrito está vacío. <a routerLink="/tienda">Ver el catálogo</a></p>
      }
    }

    @if (store.cartGroups().length) {
      <h2>Total: {{ money(store.cartTotal()) }}</h2>
      <form class="mk-form" [formGroup]="form" (ngSubmit)="confirm()">
        <mat-form-field>
          <mat-label>Teléfono</mat-label>
          <input matInput type="tel" formControlName="phone" placeholder="8888-8888" />
          <mat-error>Escribe un teléfono de 8 dígitos.</mat-error>
        </mat-form-field>
        <mat-form-field>
          <mat-label>Entrega</mat-label>
          <mat-select formControlName="delivery">
            <mat-option value="Retiro">Retiro en la tienda</mat-option>
            <mat-option value="Envío coordinado">Envío coordinado con el vendedor</mat-option>
          </mat-select>
        </mat-form-field>
        <div class="mk-row">
          <button mat-flat-button type="submit" [disabled]="store.cartBlocked()">
            Confirmar pedido
          </button>
        </div>
      </form>
    }
  `,
})
export class Cart {
  protected readonly store = inject(MarketplaceStore);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly money = colones;
  protected readonly placed = signal<number[]>([]);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    phone: ['', [Validators.required, Validators.pattern(/^\d{4}-?\d{4}$/)]],
    delivery: ['Retiro' as Delivery, Validators.required],
  });

  protected change(productId: number, quantity: number): void {
    this.report(this.store.setQuantity(productId, quantity));
  }

  protected confirm(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { phone, delivery } = this.form.getRawValue();
    const result = this.store.checkout(phone, delivery);
    if ('error' in result) this.report(result.error);
    else this.placed.set(result.ids);
  }

  private report(error: string | null): void {
    if (error) this.snackBar.open(error, 'Cerrar', { duration: 3500 });
  }
}

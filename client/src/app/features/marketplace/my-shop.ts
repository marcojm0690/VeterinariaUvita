import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';

import { CATEGORIES, Category, colones, Product } from './marketplace.models';
import { MarketplaceStore } from './marketplace.store';
import { OrderCard } from './order-card';

@Component({
  selector: 'app-my-shop',
  imports: [
    FormsModule,
    ReactiveFormsModule,
    OrderCard,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
  ],
  templateUrl: './my-shop.html',
})
export class MyShop {
  protected readonly store = inject(MarketplaceStore);
  private readonly snackBar = inject(MatSnackBar);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly categories = CATEGORIES;
  protected readonly money = colones;

  /** En la demostración se puede ver como cualquier tienda que ya fue aprobada. */
  protected readonly shops = computed(() =>
    this.store.sellers().filter((s) => s.status === 'Aprobada' || s.status === 'Suspendida'),
  );
  private readonly chosen = signal(1);
  protected readonly shop = computed(
    () => this.shops().find((s) => s.id === this.chosen()) ?? this.shops()[0],
  );
  protected readonly orders = computed(() =>
    this.store.orders().filter((o) => o.sellerId === this.shop()?.id),
  );
  protected readonly products = computed(() =>
    this.store.products().filter((p) => p.sellerId === this.shop()?.id),
  );

  /** null: formulario cerrado; 0: producto nuevo. */
  protected readonly editing = signal<number | null>(null);
  protected readonly productForm = this.fb.group({
    name: ['', Validators.required],
    description: ['', Validators.required],
    category: ['Alimento' as Category, Validators.required],
    price: [0, [Validators.required, Validators.min(1), Validators.pattern(/^\d+$/)]],
    stock: [0, [Validators.required, Validators.min(0), Validators.pattern(/^\d+$/)]],
  });
  protected readonly applicationForm = this.fb.group({
    name: ['', Validators.required],
    legalId: ['', Validators.required],
    phone: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    description: ['', Validators.required],
  });

  protected choose(id: number): void {
    this.chosen.set(id);
    this.editing.set(null);
  }

  protected edit(product?: Product): void {
    this.productForm.reset(product);
    this.editing.set(product?.id ?? 0);
  }

  protected save(): void {
    if (this.productForm.invalid) {
      this.productForm.markAllAsTouched();
      return;
    }
    const error = this.store.saveProduct(
      this.shop().id,
      this.productForm.getRawValue(),
      this.editing() || undefined,
    );
    this.report(error, 'Producto guardado');
    if (!error) this.editing.set(null);
  }

  protected cancelOrder(orderId: number, reason: string): void {
    this.report(this.store.cancelBySeller(orderId, reason), 'Pedido cancelado');
  }

  protected resend(): void {
    this.applicationForm.reset(this.store.myApplication()!);
  }

  protected apply(): void {
    if (this.applicationForm.invalid) {
      this.applicationForm.markAllAsTouched();
      return;
    }
    this.report(this.store.apply(this.applicationForm.getRawValue()), 'Solicitud enviada');
  }

  private report(error: string | null, success: string): void {
    this.snackBar.open(error ?? success, 'Cerrar', { duration: 3000 });
  }
}

import { computed, Injectable, signal } from '@angular/core';

import { mockState } from './marketplace.data';
import {
  Delivery,
  MarketplaceState,
  Order,
  OrderStatus,
  Product,
  ProductData,
  Seller,
  SellerApplication,
  SellerStatus,
} from './marketplace.models';

const STORAGE_KEY = 'uvita-marketplace-demo-v1';

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  Pendiente: 'En preparación',
  'En preparación': 'Listo',
  Listo: 'Entregado',
};

export interface CartLine {
  product: Product;
  quantity: number;
  /** Impide confirmar el pedido. */
  problem: string | null;
  previousPrice: number | null;
}

export interface CartGroup {
  seller: Seller;
  lines: CartLine[];
  subtotal: number;
}

/**
 * Marketplace simulado: guarda todo en el navegador y no llama a la API.
 * Los métodos que pueden fallar devuelven el mensaje de error, o null si todo salió bien.
 */
@Injectable({ providedIn: 'root' })
export class MarketplaceStore {
  private readonly state = signal<MarketplaceState>(load());

  readonly sellers = computed(() => this.state().sellers);
  readonly products = computed(() => this.state().products);
  readonly orders = computed(() => [...this.state().orders].sort((a, b) => b.id - a.id));
  readonly myApplication = computed(
    () => this.sellers().find((s) => s.id === this.state().myApplicationId) ?? null,
  );
  readonly catalog = computed(() => this.products().filter((p) => this.isVisible(p)));
  readonly cartCount = computed(() => this.state().cart.reduce((n, item) => n + item.quantity, 0));

  readonly cartGroups = computed<CartGroup[]>(() => {
    const groups = new Map<number, CartGroup>();
    for (const item of this.state().cart) {
      const product = this.product(item.productId);
      if (!product) continue;

      const group = groups.get(product.sellerId) ?? {
        seller: this.seller(product.sellerId)!,
        lines: [],
        subtotal: 0,
      };
      group.lines.push({
        product,
        quantity: item.quantity,
        problem: this.problem(product, item.quantity),
        previousPrice: item.price === product.price ? null : item.price,
      });
      group.subtotal += product.price * item.quantity;
      groups.set(product.sellerId, group);
    }
    return [...groups.values()];
  });

  readonly cartTotal = computed(() => this.cartGroups().reduce((sum, g) => sum + g.subtotal, 0));
  readonly cartBlocked = computed(() =>
    this.cartGroups().some((g) => g.lines.some((line) => line.problem)),
  );

  seller(id: number): Seller | undefined {
    return this.sellers().find((s) => s.id === id);
  }

  product(id: number): Product | undefined {
    return this.products().find((p) => p.id === id);
  }

  isVisible(product: Product): boolean {
    return product.active && this.seller(product.sellerId)?.status === 'Aprobada';
  }

  // Carrito y pedidos del cliente

  addToCart(productId: number): string | null {
    const current = this.state().cart.find((i) => i.productId === productId)?.quantity ?? 0;
    return this.setQuantity(productId, current + 1);
  }

  setQuantity(productId: number, quantity: number): string | null {
    const product = this.product(productId);
    if (!product) return 'El producto no existe.';
    if (quantity < 1) return 'La cantidad mínima es 1.';

    const existing = this.state().cart.find((i) => i.productId === productId);
    // Siempre se puede reducir, aunque ya no alcancen las existencias
    const problem = this.problem(product, quantity);
    if (problem && !(existing && quantity < existing.quantity)) return problem;

    this.change((s) => ({
      ...s,
      cart: existing
        ? s.cart.map((i) => (i.productId === productId ? { ...i, quantity } : i))
        : [...s.cart, { productId, quantity, price: product.price }],
    }));
    return null;
  }

  removeFromCart(productId: number): void {
    this.change((s) => ({ ...s, cart: s.cart.filter((i) => i.productId !== productId) }));
  }

  /** Crea un pedido por vendedor. Si algún producto no alcanza, no crea ninguno. */
  checkout(phone: string, delivery: Delivery): { ids: number[] } | { error: string } {
    const groups = this.cartGroups();
    if (!groups.length) return { error: 'El carrito está vacío.' };

    const failed = groups.flatMap((g) => g.lines).find((line) => line.problem);
    if (failed) return { error: `${failed.product.name}: ${failed.problem}` };

    let nextId = this.state().nextId;
    const createdAt = new Date().toISOString();
    const orders: Order[] = groups.map((group) => ({
      id: nextId++,
      sellerId: group.seller.id,
      createdAt,
      phone,
      delivery,
      status: 'Pendiente',
      cancelReason: '',
      lines: group.lines.map(({ product, quantity }) => ({
        productId: product.id,
        name: product.name,
        price: product.price,
        quantity,
      })),
    }));

    const bought = new Map(this.state().cart.map((i) => [i.productId, i.quantity]));
    this.change((s) => ({
      ...s,
      nextId,
      cart: [],
      orders: [...s.orders, ...orders],
      products: s.products.map((p) => ({ ...p, stock: p.stock - (bought.get(p.id) ?? 0) })),
    }));
    return { ids: orders.map((o) => o.id) };
  }

  cancelByCustomer(orderId: number): string | null {
    return this.cancel(orderId, 'Cancelado por el cliente', ['Pendiente']);
  }

  // Vendedor

  nextStatus(status: OrderStatus): OrderStatus | undefined {
    return NEXT_STATUS[status];
  }

  advance(orderId: number): void {
    this.change((s) => ({
      ...s,
      orders: s.orders.map((o) =>
        o.id === orderId ? { ...o, status: NEXT_STATUS[o.status] ?? o.status } : o,
      ),
    }));
  }

  cancelBySeller(orderId: number, reason: string): string | null {
    if (!reason.trim()) return 'Escribe el motivo de la cancelación.';
    return this.cancel(orderId, reason.trim(), ['Pendiente', 'En preparación']);
  }

  saveProduct(sellerId: number, data: ProductData, productId?: number): string | null {
    if (this.seller(sellerId)?.status !== 'Aprobada') return 'La tienda no está aprobada.';
    if (!data.name.trim()) return 'Escribe el nombre del producto.';
    if (!Number.isInteger(data.price) || data.price <= 0) {
      return 'El precio debe ser un número entero mayor que cero.';
    }
    if (!Number.isInteger(data.stock) || data.stock < 0) {
      return 'Las existencias deben ser un número entero, cero o más.';
    }
    if (productId && this.product(productId)?.sellerId !== sellerId) {
      return 'El producto es de otra tienda.';
    }

    this.change((s) =>
      productId
        ? { ...s, products: s.products.map((p) => (p.id === productId ? { ...p, ...data } : p)) }
        : {
            ...s,
            nextId: s.nextId + 1,
            products: [...s.products, { ...data, id: s.nextId, sellerId, active: true }],
          },
    );
    return null;
  }

  setActive(productId: number, active: boolean): void {
    this.change((s) => ({
      ...s,
      products: s.products.map((p) => (p.id === productId ? { ...p, active } : p)),
    }));
  }

  /** Envía la solicitud, o la reenvía si fue rechazada. */
  apply(data: SellerApplication): string | null {
    const current = this.myApplication();
    if (current && current.status !== 'Rechazada') return 'Ya tienes una solicitud activa.';
    if (Object.values(data).some((value) => !value.trim())) return 'Completa todos los campos.';

    this.change((s) => {
      const id = current?.id ?? s.nextId;
      const seller: Seller = { ...data, id, status: 'Pendiente', reason: '' };
      return {
        ...s,
        nextId: current ? s.nextId : s.nextId + 1,
        myApplicationId: id,
        sellers: current
          ? s.sellers.map((x) => (x.id === id ? seller : x))
          : [...s.sellers, seller],
      };
    });
    return null;
  }

  // Administrador

  approve(sellerId: number): void {
    this.setSellerStatus(sellerId, 'Aprobada', '');
  }

  reject(sellerId: number, reason: string): string | null {
    if (!reason.trim()) return 'Escribe el motivo del rechazo.';
    this.setSellerStatus(sellerId, 'Rechazada', reason.trim());
    return null;
  }

  suspend(sellerId: number): void {
    this.setSellerStatus(sellerId, 'Suspendida', '');
  }

  reset(): void {
    this.change(() => mockState());
  }

  private problem(product: Product, quantity: number): string | null {
    if (!this.isVisible(product)) return 'Ya no está disponible.';
    if (product.stock === 0) return 'Agotado.';
    if (quantity > product.stock) return `Solo quedan ${product.stock}.`;
    return null;
  }

  private cancel(orderId: number, reason: string, allowed: OrderStatus[]): string | null {
    const order = this.state().orders.find((o) => o.id === orderId);
    if (!order) return 'El pedido no existe.';
    if (!allowed.includes(order.status)) {
      return `No se puede cancelar un pedido en estado ${order.status}.`;
    }

    this.change((s) => ({
      ...s,
      orders: s.orders.map((o) =>
        o.id === orderId ? { ...o, status: 'Cancelado', cancelReason: reason } : o,
      ),
      // Las existencias se devuelven
      products: s.products.map((p) => ({
        ...p,
        stock: p.stock + (order.lines.find((l) => l.productId === p.id)?.quantity ?? 0),
      })),
    }));
    return null;
  }

  private setSellerStatus(sellerId: number, status: SellerStatus, reason: string): void {
    this.change((s) => ({
      ...s,
      sellers: s.sellers.map((x) => (x.id === sellerId ? { ...x, status, reason } : x)),
    }));
  }

  private change(update: (state: MarketplaceState) => MarketplaceState): void {
    this.state.update(update);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state()));
    } catch {
      // Sin almacenamiento (modo privado, por ejemplo) los datos duran hasta recargar
    }
  }
}

function load(): MarketplaceState {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved) as MarketplaceState;
  } catch {
    // Datos ilegibles o sin almacenamiento: se empieza de nuevo
  }
  return mockState();
}

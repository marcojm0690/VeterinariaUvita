export type SellerStatus = 'Pendiente' | 'Aprobada' | 'Rechazada' | 'Suspendida';
export type OrderStatus = 'Pendiente' | 'En preparación' | 'Listo' | 'Entregado' | 'Cancelado';
export type Delivery = 'Retiro' | 'Envío coordinado';

export const CATEGORIES = ['Alimento', 'Juguetes', 'Higiene', 'Accesorios'] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_ICONS: Record<Category, string> = {
  Alimento: 'restaurant',
  Juguetes: 'sports_baseball',
  Higiene: 'soap',
  Accesorios: 'pets',
};

export interface SellerApplication {
  name: string;
  legalId: string;
  phone: string;
  email: string;
  description: string;
}

export interface Seller extends SellerApplication {
  id: number;
  status: SellerStatus;
  /** Motivo del rechazo o de la suspensión. */
  reason: string;
}

export interface ProductData {
  name: string;
  description: string;
  category: Category;
  /** Colones enteros. */
  price: number;
  stock: number;
}

export interface Product extends ProductData {
  id: number;
  sellerId: number;
  active: boolean;
}

export interface CartItem {
  productId: number;
  quantity: number;
  /** Precio al agregarlo, para avisar si cambió. */
  price: number;
}

export interface OrderLine {
  productId: number;
  name: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: number;
  sellerId: number;
  createdAt: string;
  phone: string;
  delivery: Delivery;
  status: OrderStatus;
  cancelReason: string;
  lines: OrderLine[];
}

export interface MarketplaceState {
  sellers: Seller[];
  products: Product[];
  cart: CartItem[];
  orders: Order[];
  /** Solicitud de vendedor del usuario de demostración. */
  myApplicationId: number | null;
  nextId: number;
}

export function colones(amount: number): string {
  return `₡${amount.toLocaleString('es-CR')}`;
}

export function orderTotal(order: Order): number {
  return order.lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
}

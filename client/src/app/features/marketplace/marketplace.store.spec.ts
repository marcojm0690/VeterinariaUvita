import { TestBed } from '@angular/core/testing';

import { MarketplaceStore } from './marketplace.store';

describe('MarketplaceStore', () => {
  let store: MarketplaceStore;

  beforeEach(() => {
    store = TestBed.inject(MarketplaceStore);
    store.reset();
  });

  const stock = (id: number) => store.product(id)!.stock;

  function buy(...ids: number[]): number[] {
    ids.forEach((id) => expect(store.addToCart(id)).toBeNull());
    const result = store.checkout('8888-8888', 'Retiro');
    if ('error' in result) throw new Error(result.error);
    return result.ids;
  }

  it('shows only products from approved shops', () => {
    expect(store.catalog().some((p) => p.sellerId === 3)).toBe(false);
    store.approve(3);
    expect(store.catalog().some((p) => p.sellerId === 3)).toBe(true);
    store.suspend(3);
    expect(store.catalog().some((p) => p.sellerId === 3)).toBe(false);
  });

  it('does not add more than the stock', () => {
    expect(store.addToCart(104)).toBe('Agotado.');
    expect(store.addToCart(205)).toBeNull();
    expect(store.addToCart(205)).toBe('Solo quedan 1.');
    expect(store.cartCount()).toBe(1);
  });

  it('creates one order per seller, lowers stock and empties the cart', () => {
    const ids = buy(101, 201);

    expect(ids).toHaveLength(2);
    expect(
      store
        .orders()
        .map((o) => o.sellerId)
        .sort(),
    ).toEqual([1, 2]);
    expect(stock(101)).toBe(11);
    expect(store.cartCount()).toBe(0);
  });

  it('creates no order when one product is no longer available', () => {
    store.addToCart(101);
    store.addToCart(201);
    store.setActive(201, false);

    expect(store.checkout('8888-8888', 'Retiro')).toHaveProperty('error');
    expect(store.orders()).toHaveLength(0);
    expect(stock(101)).toBe(12);
  });

  it('keeps the price paid and warns about a price change in the cart', () => {
    store.addToCart(101);
    const { name, description, category, stock: units } = store.product(101)!;
    store.saveProduct(1, { name, description, category, stock: units, price: 20000 }, 101);

    expect(store.cartGroups()[0].lines[0].previousPrice).toBe(18500);
    store.checkout('8888-8888', 'Retiro');
    expect(store.orders()[0].lines[0].price).toBe(20000);
  });

  it('returns the stock when the customer cancels a pending order', () => {
    const [id] = buy(101);

    expect(store.cancelByCustomer(id)).toBeNull();
    expect(stock(101)).toBe(12);
    expect(store.cancelByCustomer(id)).not.toBeNull();
    expect(stock(101)).toBe(12);
  });

  it('only lets the customer cancel while pending, and the seller until it is ready', () => {
    const [id] = buy(101);
    store.advance(id);

    expect(store.cancelByCustomer(id)).not.toBeNull();
    expect(store.cancelBySeller(id, ' ')).not.toBeNull();
    store.advance(id);
    expect(store.cancelBySeller(id, 'Sin producto')).not.toBeNull();
    store.advance(id);
    expect(store.orders()[0].status).toBe('Entregado');
  });

  it('rejects invalid prices and stock, and products of another shop', () => {
    const data = {
      name: 'Plato',
      description: '',
      category: 'Accesorios' as const,
      price: 1000,
      stock: 1,
    };

    expect(store.saveProduct(1, { ...data, price: 0 })).not.toBeNull();
    expect(store.saveProduct(1, { ...data, price: 10.5 })).not.toBeNull();
    expect(store.saveProduct(1, { ...data, stock: -1 })).not.toBeNull();
    expect(store.saveProduct(1, data, 201)).not.toBeNull();
    expect(store.saveProduct(3, data)).not.toBeNull();
    expect(store.saveProduct(1, data)).toBeNull();
  });

  it('allows one active application and resending a rejected one', () => {
    const data = {
      name: 'Nueva',
      legalId: '1-1111-1111',
      phone: '8888-8888',
      email: 'a@b.com',
      description: 'x',
    };

    expect(store.apply(data)).toBeNull();
    expect(store.apply(data)).not.toBeNull();
    store.reject(store.myApplication()!.id, 'Falta información');
    expect(store.myApplication()!.reason).toBe('Falta información');
    expect(store.apply(data)).toBeNull();
    expect(store.myApplication()!.status).toBe('Pendiente');
    expect(store.sellers()).toHaveLength(4);
  });
});

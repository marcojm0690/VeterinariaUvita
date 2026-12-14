import { Category, MarketplaceState, Product, Seller } from './marketplace.models';

function seller(id: number, name: string, status: Seller['status'] = 'Aprobada'): Seller {
  return {
    id,
    name,
    status,
    reason: '',
    legalId: `3-101-00000${id}`,
    phone: '8888-0000',
    email: `tienda${id}@ejemplo.com`,
    description: 'Tienda de demostración.',
  };
}

function product(
  id: number,
  sellerId: number,
  category: Category,
  name: string,
  price: number,
  stock: number,
  description: string,
): Product {
  return { id, sellerId, category, name, price, stock, description, active: true };
}

/** Datos ficticios. Se entrega una copia nueva en cada llamada. */
export function mockState(): MarketplaceState {
  return {
    sellers: [
      seller(1, 'Huellitas Uvita'),
      seller(2, 'Patitas del Sur'),
      seller(3, 'Mundo Animal Bahía', 'Pendiente'),
    ],
    products: [
      product(
        101,
        1,
        'Alimento',
        'Alimento para perro adulto 8 kg',
        18500,
        12,
        'Croquetas de pollo y arroz.',
      ),
      product(102, 1, 'Alimento', 'Premios dentales', 3200, 30, 'Paquete de 12 unidades.'),
      product(
        103,
        1,
        'Higiene',
        'Champú antipulgas 500 ml',
        5400,
        8,
        'Para perros y gatos mayores de 3 meses.',
      ),
      product(
        104,
        1,
        'Juguetes',
        'Pelota resistente',
        2500,
        0,
        'Caucho flotante, ideal para la playa.',
      ),
      product(105, 1, 'Accesorios', 'Correa reflectiva', 6800, 15, 'Largo de 1,5 metros.'),
      product(201, 2, 'Alimento', 'Alimento para gato 3 kg', 11200, 10, 'Sabor atún y salmón.'),
      product(202, 2, 'Juguetes', 'Caña con plumas', 2900, 20, 'Juguete interactivo para gatos.'),
      product(203, 2, 'Accesorios', 'Cama lavable mediana', 14900, 4, 'Funda removible.'),
      product(204, 2, 'Higiene', 'Arena sanitaria 5 kg', 4600, 25, 'Aglutinante y sin perfume.'),
      product(
        205,
        2,
        'Accesorios',
        'Transportadora pequeña',
        16500,
        1,
        'Para mascotas de hasta 7 kg.',
      ),
      product(301, 3, 'Juguetes', 'Cuerda para morder', 1900, 18, 'Algodón trenzado.'),
    ],
    cart: [],
    orders: [],
    myApplicationId: null,
    nextId: 1000,
  };
}

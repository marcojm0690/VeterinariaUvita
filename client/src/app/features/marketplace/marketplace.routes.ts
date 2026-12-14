import { Routes } from '@angular/router';

export const marketplaceRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./marketplace').then((m) => m.Marketplace),
    children: [
      { path: '', loadComponent: () => import('./catalog').then((m) => m.Catalog) },
      {
        path: 'producto/:id',
        loadComponent: () => import('./product-detail').then((m) => m.ProductDetail),
      },
      { path: 'carrito', loadComponent: () => import('./cart').then((m) => m.Cart) },
      { path: 'pedidos', loadComponent: () => import('./my-orders').then((m) => m.MyOrders) },
      { path: 'mi-tienda', loadComponent: () => import('./my-shop').then((m) => m.MyShop) },
      {
        path: 'admin',
        loadComponent: () => import('./marketplace-admin').then((m) => m.MarketplaceAdmin),
      },
    ],
  },
];

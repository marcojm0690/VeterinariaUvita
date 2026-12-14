import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', loadComponent: () => import('./features/home/home').then((m) => m.Home) },
  {
    path: 'owners',
    children: [
      { path: '', loadComponent: () => import('./features/owners/owner-list').then((m) => m.OwnerList) },
      { path: 'new', loadComponent: () => import('./features/owners/owner-form').then((m) => m.OwnerForm) },
      { path: ':id', loadComponent: () => import('./features/owners/owner-form').then((m) => m.OwnerForm) },
    ],
  },

  {
    path: 'pets/consulta',
    loadComponent: () => import('./features/pets/pet-detail').then((m) => m.PetDetail),
  },
  {
    path: 'pets',
    children: [
      { path: '', loadComponent: () => import('./features/pets/pet-list').then((m) => m.PetList) },
      { path: 'new', loadComponent: () => import('./features/pets/pet-form').then((m) => m.PetForm) },
      { path: ':id', loadComponent: () => import('./features/pets/pet-form').then((m) => m.PetForm) },
      { path: ':id/details', loadComponent: () => import('./features/pets/pet-detail').then((m) => m.PetDetail) },
      {
        path: ':id/summary',
        loadComponent: () => import('./features/pets/clinical-summary').then((m) => m.ClinicalSummaryPage),
      },
      {
        path: ':id/timeline',
        loadComponent: () => import('./features/pets/clinical-timeline').then((m) => m.ClinicalTimelinePage),
      },
    ],
  },
  {
    path: 'veterinarians',
    loadComponent: () => import('./features/veterinarians/veterinarian-list').then((m) => m.VeterinarianList),
  },
  {
    path: 'appointments',
    loadComponent: () => import('./features/appointments/appointment-list').then((m) => m.AppointmentList),
  },
  {
    path: 'tienda',
    loadChildren: () => import('./features/marketplace/marketplace.routes').then((m) => m.marketplaceRoutes),
  },
  { path: '**', redirectTo: '' },
];

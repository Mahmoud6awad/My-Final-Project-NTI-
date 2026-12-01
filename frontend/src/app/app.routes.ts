import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';
import { HomePage } from './features/home/home-page';

export const routes: Routes = [
  { path: '', component: HomePage },
  {
    path: 'products',
    loadComponent: () => import('./features/catalog/catalog-page').then(m => m.CatalogPage)
  },
  {
    path: 'product/:id',
    loadComponent: () => import('./features/product-detail/product-detail-page').then(m => m.ProductDetailPage)
  },
  {
    path: 'favorites',
    loadComponent: () => import('./features/favorites/favorites-page').then(m => m.FavoritesPage)
  },
  {
    path: 'cart',
    loadComponent: () => import('./features/cart/cart-page').then(m => m.CartPage)
  },
  {
    path: 'checkout',
    loadComponent: () => import('./features/checkout/checkout-page').then(m => m.CheckoutPage)
  },
  {
    path: 'order-confirmation',
    loadComponent: () => import('./features/checkout/checkout-page').then(m => m.CheckoutPage)
  },
  {
    path: 'track-order',
    loadComponent: () => import('./features/track-order/track-order-page').then(m => m.TrackOrderPage)
  },
  {
    path: 'delivery',
    loadComponent: () => import('./features/delivery/delivery-page').then(m => m.DeliveryPage)
  },
  {
    path: 'login',
    loadComponent: () => import('./features/login/login-page').then(m => m.LoginPage)
  },
  {
    path: 'admin',
    canActivate: [authGuard],
    loadComponent: () => import('./features/admin/admin-dashboard-page').then(m => m.AdminDashboardPage)
  },
  {
    path: '**',
    loadComponent: () => import('./features/not-found/not-found-page').then(m => m.NotFoundPage)
  }
];

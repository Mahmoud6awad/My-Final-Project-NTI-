import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Category, DashboardStats, Order, Product, StoreSettings } from './models';

const API = 'http://localhost:4000/api';

export interface ProductPayload {
  name: string;
  description: string;
  price: number;
  quantity: number;
  image: string;
  categoryId: string;
  isFeatured: boolean;
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  constructor(private readonly http: HttpClient) {}

  getDashboardStats(): Observable<{ stats: DashboardStats }> {
    return this.http.get<{ stats: DashboardStats }>(`${API}/dashboard/stats`);
  }

  listOrders(status = '', search = '', page = 1, limit = 50): Observable<{ items: Order[]; total: number; page: number; limit: number }> {
    let params = new HttpParams().set('page', String(page)).set('limit', String(limit));
    if (status) params = params.set('status', status);
    if (search.trim()) params = params.set('search', search.trim());
    return this.http.get<{ items: Order[]; total: number; page: number; limit: number }>(`${API}/orders`, { params });
  }

  getOrder(id: string): Observable<{ order: Order }> {
    return this.http.get<{ order: Order }>(`${API}/orders/${id}`);
  }

  updateOrderStatus(id: string, status: string): Observable<{ order: Order; notificationError?: string }> {
    return this.http.patch<{ order: Order; notificationError?: string }>(`${API}/orders/${id}/status`, { status });
  }

  retryAcceptanceEmail(id: string): Observable<{ order: Order }> {
    return this.http.post<{ order: Order }>(`${API}/orders/${id}/acceptance-email`, {});
  }

  createProduct(payload: ProductPayload): Observable<{ product: Product }> {
    return this.http.post<{ product: Product }>(`${API}/products`, payload);
  }

  updateProduct(id: string, payload: ProductPayload): Observable<{ product: Product }> {
    return this.http.put<{ product: Product }>(`${API}/products/${id}`, payload);
  }

  deleteProduct(id: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${API}/products/${id}`);
  }

  uploadProductImage(file: File): Observable<{ imageUrl: string }> {
    const formData = new FormData();
    formData.append('image', file);
    return this.http.post<{ imageUrl: string }>(`${API}/products/upload`, formData);
  }

  createCategory(payload: { name: string; description: string; image?: string }): Observable<{ category: Category }> {
    return this.http.post<{ category: Category }>(`${API}/categories`, payload);
  }

  updateCategory(id: string, payload: { name: string; description: string; image?: string }): Observable<{ category: Category }> {
    return this.http.put<{ category: Category }>(`${API}/categories/${id}`, payload);
  }

  deleteCategory(id: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${API}/categories/${id}`);
  }

  getSettings(): Observable<{ settings: StoreSettings }> {
    return this.http.get<{ settings: StoreSettings }>(`${API}/settings`);
  }

  updateSettings(payload: StoreSettings): Observable<{ settings: StoreSettings }> {
    return this.http.put<{ settings: StoreSettings }>(`${API}/settings`, payload);
  }
}

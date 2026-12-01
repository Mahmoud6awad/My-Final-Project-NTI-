import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { Category, Product } from '../../core/models';
import { StoreService } from '../../core/store.service';
import { TranslatePipe } from '../../core/language';
import { ProductCardComponent } from '../../shared/product-card/product-card';

@Component({
  selector: 'app-catalog-page',
  standalone: true,
  imports: [FormsModule, ProductCardComponent, TranslatePipe],
  templateUrl: './catalog-page.html',
  styleUrl: './catalog-page.css'
})
export class CatalogPage implements OnInit, OnDestroy {
  readonly products = signal<Product[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly total = signal(0);
  readonly loading = signal(true);
  readonly error = signal('');

  search = '';
  categoryFilter = '';
  sort = 'newest';

  private searchTimer?: number;
  private querySub?: Subscription;

  constructor(
    private readonly store: StoreService,
    private readonly route: ActivatedRoute,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    this.store.categories().subscribe({
      next: res => this.categories.set(res.categories),
      error: () => this.error.set('Unable to load categories. Start the API and try again.')
    });

    this.querySub = this.route.queryParamMap.subscribe(params => {
      this.search = params.get('search') || '';
      this.categoryFilter = params.get('category') || '';
      const sortParam = params.get('sort') || 'newest';
      this.sort = ['newest', 'price_asc', 'price_desc'].includes(sortParam) ? sortParam : 'newest';
      this.loadProducts();
    });
  }

  ngOnDestroy(): void {
    this.querySub?.unsubscribe();
    window.clearTimeout(this.searchTimer);
  }

  loadProducts(): void {
    this.loading.set(true);
    this.error.set('');
    this.store.products(this.search.trim(), this.categoryFilter, this.sort).subscribe({
      next: res => {
        this.products.set(res.items);
        this.total.set(res.total);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Could not load products. Make sure the API is running.');
        this.loading.set(false);
      }
    });
  }

  onSearchInput(): void {
    window.clearTimeout(this.searchTimer);
    this.searchTimer = window.setTimeout(() => this.syncQueryParams(), 280);
  }

  selectCategory(id: string): void {
    this.categoryFilter = id;
    this.syncQueryParams();
  }

  onSortChange(): void {
    this.syncQueryParams();
  }

  clearFilters(): void {
    this.search = '';
    this.categoryFilter = '';
    this.sort = 'newest';
    this.syncQueryParams();
  }

  syncQueryParams(): void {
    const queryParams: Record<string, string> = {};
    if (this.search.trim()) queryParams['search'] = this.search.trim();
    if (this.categoryFilter) queryParams['category'] = this.categoryFilter;
    if (this.sort !== 'newest') queryParams['sort'] = this.sort;
    this.router.navigate([], { relativeTo: this.route, queryParams });
  }
}

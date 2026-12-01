import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { Product } from '../../core/models';
import { StoreService } from '../../core/store.service';
import { TranslatePipe } from '../../core/language';
import { FALLBACK_PRODUCT_IMAGE, ProductCardComponent } from '../../shared/product-card/product-card';

@Component({
  selector: 'app-product-detail-page',
  standalone: true,
  imports: [CurrencyPipe, RouterLink, ProductCardComponent, TranslatePipe],
  templateUrl: './product-detail-page.html',
  styleUrl: './product-detail-page.css'
})
export class ProductDetailPage implements OnInit, OnDestroy {
  readonly product = signal<Product | null>(null);
  readonly related = signal<Product[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly quantity = signal(1);
  readonly fallbackImage = FALLBACK_PRODUCT_IMAGE;

  private paramSub?: Subscription;

  constructor(
    readonly store: StoreService,
    private readonly route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.paramSub = this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) this.loadProduct(id);
    });
  }

  ngOnDestroy(): void {
    this.paramSub?.unsubscribe();
  }

  loadProduct(id: string): void {
    this.loading.set(true);
    this.error.set('');
    this.product.set(null);
    this.related.set([]);
    this.quantity.set(1);

    this.store.product(id).subscribe({
      next: res => {
        this.product.set(res.product);
        this.loading.set(false);
        const categoryId = this.categoryId(res.product);
        if (categoryId) {
          this.store.products('', categoryId, 'newest').subscribe({
            next: rel => this.related.set(rel.items.filter(item => item._id !== res.product._id).slice(0, 4)),
            error: () => undefined
          });
        }
      },
      error: () => {
        this.error.set('This product could not be found.');
        this.loading.set(false);
      }
    });
  }

  categoryName(product: Product): string {
    return typeof product.categoryId === 'string' ? '' : product.categoryId?.name || '';
  }

  categoryId(product: Product): string {
    return typeof product.categoryId === 'string' ? product.categoryId : product.categoryId?._id || '';
  }

  stepQuantity(delta: number, max: number): void {
    const next = Math.max(1, Math.min(Math.max(1, max), this.quantity() + delta));
    this.quantity.set(next);
  }

  addToCart(product: Product): void {
    this.store.add(product, this.quantity());
  }

  toggleFavorite(product: Product): void {
    this.store.toggleFavorite(product._id);
  }

  isFavorite(product: Product): boolean {
    return this.store.isFavorite(product._id);
  }
}

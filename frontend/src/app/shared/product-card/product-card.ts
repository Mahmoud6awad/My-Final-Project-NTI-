import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Product } from '../../core/models';
import { TranslatePipe } from '../../core/language';
import { StoreService } from '../../core/store.service';

export const FALLBACK_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=800&q=80';

@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [CurrencyPipe, RouterLink, TranslatePipe],
  templateUrl: './product-card.html',
  styleUrl: './product-card.css'
})
export class ProductCardComponent {
  @Input({ required: true }) product!: Product;
  @Output() favoriteToggled = new EventEmitter<Product>();

  readonly fallbackImage = FALLBACK_PRODUCT_IMAGE;

  constructor(readonly store: StoreService) {}

  categoryName(): string {
    return typeof this.product.categoryId === 'string'
      ? ''
      : this.product.categoryId?.name || '';
  }

  isFavorite(): boolean {
    return this.store.isFavorite(this.product._id);
  }

  toggleFavorite(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.store.toggleFavorite(this.product._id);
    this.favoriteToggled.emit(this.product);
  }

  addToCart(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.store.add(this.product, 1);
  }

  shortDescription(): string {
    const text = (this.product.description || '').trim();
    if (!text) return '';
    return text.length > 76 ? `${text.slice(0, 74).trimEnd()}…` : text;
  }

  lowStockThreshold(): number {
    return this.store.storeSettings().lowStockThreshold ?? 5;
  }
}

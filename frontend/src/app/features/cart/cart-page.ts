import { Component } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CartItem } from '../../core/models';
import { StoreService } from '../../core/store.service';
import { TranslatePipe } from '../../core/language';
import { FALLBACK_PRODUCT_IMAGE } from '../../shared/product-card/product-card';

@Component({
  selector: 'app-cart-page',
  standalone: true,
  imports: [CurrencyPipe, RouterLink, TranslatePipe],
  templateUrl: './cart-page.html',
  styleUrl: './cart-page.css'
})
export class CartPage {
  readonly fallbackImage = FALLBACK_PRODUCT_IMAGE;

  constructor(readonly store: StoreService) {}

  stepQuantity(item: CartItem, delta: number): void {
    this.store.setQuantity(item.product._id, item.quantity + delta);
  }

  onInputChange(item: CartItem, event: Event): void {
    const input = event.target as HTMLInputElement;
    const clamped = this.store.setQuantity(item.product._id, Number(input.value));
    input.value = String(clamped);
  }

  subtotal(): number {
    return this.store.cartTotal();
  }

  deliveryFee(): number {
    return Number(this.store.storeSettings().deliveryFee || 0);
  }

  total(): number {
    return this.subtotal() + this.deliveryFee();
  }
}

import { Component, OnInit, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { StoreService } from '../../core/store.service';
import { TranslatePipe } from '../../core/language';

@Component({
  selector: 'app-checkout-page',
  standalone: true,
  imports: [CurrencyPipe, FormsModule, RouterLink, TranslatePipe],
  templateUrl: './checkout-page.html',
  styleUrl: './checkout-page.css'
})
export class CheckoutPage implements OnInit {
  readonly isConfirmationRoute = signal(false);
  readonly confirmationOrderNumber = signal('');
  readonly loading = signal(false);
  readonly error = signal('');

  customerName = '';
  phone = '';
  alternatePhone = '';
  city = '';
  area = '';
  address = '';
  deliveryInstructions = '';

  constructor(
    readonly store: StoreService,
    private readonly router: Router,
    private readonly route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    const isConfirm = this.router.url.split('?')[0].startsWith('/order-confirmation');
    this.isConfirmationRoute.set(isConfirm);
    if (isConfirm) {
      this.confirmationOrderNumber.set(this.route.snapshot.queryParamMap.get('orderNumber') || '');
    }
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

  submitOrder(form: HTMLFormElement): void {
    if (!form.reportValidity() || !this.store.cart().length || this.loading()) return;
    this.error.set('');
    this.loading.set(true);

    const payload = {
      customerName: this.customerName.trim(),
      phone: this.phone.trim(),
      alternatePhone: this.alternatePhone.trim(),
      city: this.city.trim(),
      area: this.area.trim(),
      address: this.address.trim(),
      deliveryInstructions: this.deliveryInstructions.trim(),
      items: this.store.cart().map(item => ({
        productId: item.product._id,
        quantity: item.quantity
      }))
    };

    this.store.createOrder(payload).subscribe({
      next: res => {
        this.store.setConfirmation(res.order);
        this.store.clearCart();
        this.loading.set(false);
        this.router.navigate(['/order-confirmation'], {
          queryParams: { orderNumber: res.order.orderNumber }
        });
      },
      error: res => {
        this.error.set(res.error?.message || 'We could not submit your order. Please try again.');
        this.loading.set(false);
      }
    });
  }
}

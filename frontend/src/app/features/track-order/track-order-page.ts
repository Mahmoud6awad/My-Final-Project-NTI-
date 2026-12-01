import { Component, OnInit, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Order } from '../../core/models';
import { StoreService } from '../../core/store.service';
import { TranslatePipe } from '../../core/language';

const TRACKING_STEPS = [
  'Pending Confirmation',
  'Confirmed',
  'Preparing',
  'Out for Delivery',
  'Delivered'
];

@Component({
  selector: 'app-track-order-page',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, FormsModule, TranslatePipe],
  templateUrl: './track-order-page.html',
  styleUrl: './track-order-page.css'
})
export class TrackOrderPage implements OnInit {
  readonly order = signal<Order | null>(null);
  readonly loading = signal(false);
  readonly arrivalLoading = signal(false);
  readonly error = signal('');
  readonly steps = TRACKING_STEPS;

  orderNumber = '';
  phone = '';

  constructor(
    private readonly store: StoreService,
    private readonly route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    const param = this.route.snapshot.queryParamMap.get('orderNumber');
    if (param) this.orderNumber = param;
  }

  lookupOrder(form: HTMLFormElement): void {
    if (!form.reportValidity() || this.loading()) return;
    this.error.set('');
    this.loading.set(true);
    this.order.set(null);

    this.store.trackOrder(this.orderNumber.trim(), this.phone.trim()).subscribe({
      next: res => {
        this.order.set(res.order);
        this.loading.set(false);
      },
      error: res => {
        this.error.set(res.error?.message || 'Unable to find that order.');
        this.loading.set(false);
      }
    });
  }

  confirmArrival(): void {
    const current = this.order();
    if (!current || this.arrivalLoading()) return;
    this.error.set('');
    this.arrivalLoading.set(true);

    this.store.confirmOrderArrival(current._id, this.phone.trim()).subscribe({
      next: res => {
        this.order.set(res.order);
        this.arrivalLoading.set(false);
        this.store.show('Order receipt confirmed.');
      },
      error: res => {
        this.error.set(res.error?.message || 'Unable to confirm order receipt.');
        this.arrivalLoading.set(false);
      }
    });
  }

  stepCompleted(status: string, step: string): boolean {
    if (status === 'Cancelled') return false;
    return this.steps.indexOf(status) >= this.steps.indexOf(step);
  }
}

import { Component } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { StoreService } from '../../core/store.service';
import { TranslatePipe } from '../../core/language';

@Component({
  selector: 'app-delivery-page',
  standalone: true,
  imports: [CurrencyPipe, RouterLink, TranslatePipe],
  templateUrl: './delivery-page.html',
  styleUrl: './delivery-page.css'
})
export class DeliveryPage {
  constructor(readonly store: StoreService) {}
}
